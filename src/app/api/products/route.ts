import { NextResponse } from "next/server";
import { getProducts, createProduct, getCategories } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode");
    let products = getProducts();

    if (mode === "retail") {
      products = products.filter(
        (p) => p.channel === "retail" || p.channel === "both" || !p.channel
      );
    } else if (mode === "wholesale") {
      products = products.filter(
        (p) => p.channel === "wholesale" || p.channel === "both" || !p.channel
      );
    }

    return NextResponse.json(
      { success: true, products },
      {
        headers: {
          "Cache-Control": mode ? "no-store" : "public, max-age=10, stale-while-revalidate=59",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    if (!isAdminAuthenticated(req)) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Admin session required to create products." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      name,
      sku,
      price,
      retailPrice,
      wholesalePrice,
      channel,
      category,
      image,
      images,
      video,
      wholesaleMinQty,
      stock,
      metal,
      target,
      occasion,
      subtitle,
      description,
      featured,
    } = body;

    const finalRetail = Number(retailPrice ?? price ?? wholesalePrice ?? 0);
    const finalWholesale = Number(wholesalePrice ?? price ?? retailPrice ?? 0);

    if (!name || (!finalRetail && !finalWholesale && !price)) {
      return NextResponse.json(
        { success: false, message: "Product Name and Price are required" },
        { status: 400 }
      );
    }

    const categories = getCategories();
    const assignedCategory = category?.trim() || (categories[0]?.name || "Uncategorized");

    const newProduct = createProduct({
      name: name.trim(),
      sku: sku || `${Math.floor(100 + Math.random() * 900)}`,
      price: finalRetail || finalWholesale,
      retailPrice: finalRetail,
      wholesalePrice: finalWholesale,
      channel: channel === "wholesale" || channel === "retail" ? channel : "both",
      category: assignedCategory,
      image: image || "https://pub-ce8688bc6c654bcfb99716f7c9373bcd.r2.dev/fab-creations/products/moon-necklace.jpg",
      images: Array.isArray(images) ? images : undefined,
      video: video ? String(video).trim() : undefined,
      wholesaleMinQty: Number(wholesaleMinQty) > 0 ? Math.floor(Number(wholesaleMinQty)) : 1,
      stock: Number(stock) || 1,
      metal: metal || "Stainless Steel",
      target: target || "Women",
      occasion: occasion || "Daily Wear",
      rating: 5.0,
      reviewsCount: 0,
      subtitle: subtitle || "Long Lasting",
      description: description ? String(description).trim() : undefined,
      featured: Boolean(featured),
    });

    return NextResponse.json(
      { success: true, product: newProduct },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("POST /api/products error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to create product" },
      { status: 500 }
    );
  }
}
