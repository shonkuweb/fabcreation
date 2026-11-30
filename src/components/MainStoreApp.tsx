"use client";

import React, { useState, useEffect, useTransition, useRef, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HomeScreen from "@/components/HomeScreen";
import ShopScreen from "@/components/ShopScreen";
import CartScreen from "@/components/CartScreen";
import AccountScreen from "@/components/AccountScreen";
import ProductDetailsScreen from "@/components/ProductDetailsScreen";
import WholesaleLoginModal from "@/components/WholesaleLoginModal";
import RetailLoginModal from "@/components/RetailLoginModal";
import NavigationDrawer from "@/components/NavigationDrawer";
import AboutUsModal from "@/components/AboutUsModal";
import CategoriesModal from "@/components/CategoriesModal";
import WholesaleGateScreen from "@/components/WholesaleGateScreen";
import CategoriesScreen from "@/components/CategoriesScreen";
import type { Product, Category, OrderItem } from "@/lib/db";
import { type StoreSettings, defaultSettings } from "@/lib/settings";
import { getCartCount, fetchCartFromServer, addToCartByMode, isUserLoggedIn, isProductVisibleInMode } from "@/lib/cart";

interface MainStoreAppProps {
  initialProducts?: Product[];
  initialCategories?: Category[];
  initialTab?: string;
  initialCategory?: string;
  initialProductId?: string;
  initialSettings?: StoreSettings;
}

export default function MainStoreApp({
  initialProducts = [],
  initialCategories = [],
  initialTab = "home",
  initialCategory,
  initialProductId,
  initialSettings,
}: MainStoreAppProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  // Dynamic store settings (hero banner, about us, offer tags)
  const [settings, setSettings] = useState<StoreSettings>(initialSettings || defaultSettings);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});
  }, []);

  // Store channel mode: "retail" | "wholesale" (defaults to "retail" without login)
  const [storeMode, setStoreMode] = useState<"retail" | "wholesale">(() => {
    const urlMode = searchParams?.get("mode");
    if (urlMode === "wholesale" || urlMode === "retail") return urlMode;
    return "retail";
  });
  const [isWholesaleLoggedIn, setIsWholesaleLoggedIn] = useState(false);
  const [isRetailLoggedIn, setIsRetailLoggedIn] = useState(false);
  const [isWholesaleLoginOpen, setIsWholesaleLoginOpen] = useState(() => {
    return searchParams?.get("login") === "true";
  });
  const [isRetailLoginOpen, setIsRetailLoginOpen] = useState(false);
  const [retailAuthMode, setRetailAuthMode] = useState<"login" | "register">("login");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAboutUsOpen, setIsAboutUsOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);

  // Resolve initial tab from prop or URL
  const [tab, setTab] = useState<"home" | "shop" | "cart" | "account" | "product" | "categories">(() => {
    const paramTab = searchParams?.get("tab") || initialTab;
    if (paramTab === "categories") return "categories";
    if (paramTab === "shop") return "shop";
    if (paramTab === "cart") return "cart";
    if (paramTab === "account") return "account";
    if (paramTab === "product" || initialProductId) return "product";
    return "home";
  });

  const [selectedCategory, setSelectedCategory] = useState<string | null>(() => {
    return searchParams?.get("cat") || initialCategory || null;
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(() => {
    const targetId = searchParams?.get("id") || initialProductId;
    if (targetId && initialProducts.length > 0) {
      return (
        initialProducts.find((p) => p.id === targetId) ||
        initialProducts.find((p) => isProductVisibleInMode(p, storeMode)) ||
        null
      );
    }
    return initialProducts.find((p) => isProductVisibleInMode(p, storeMode)) || null;
  });

  const visibleProducts = useMemo(
    () => initialProducts.filter((p) => isProductVisibleInMode(p, storeMode)),
    [initialProducts, storeMode]
  );

  const visitedProductsRef = useRef<Map<string, Product>>(new Map());
  useEffect(() => {
    initialProducts.forEach((p) => {
      if (p?.id) visitedProductsRef.current.set(p.id, p);
    });
  }, [initialProducts]);

  const findProductById = useCallback(
    (productId: string): Product | null => {
      const fromMap = visitedProductsRef.current.get(productId);
      if (fromMap) return fromMap;
      const fromInitial = initialProducts.find((p) => p.id === productId);
      if (fromInitial) return fromInitial;
      try {
        const cached = localStorage.getItem("fc_cached_products");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            const matched = parsed.find((p: Product) => p.id === productId);
            if (matched) return matched;
          }
        }
        const saved = localStorage.getItem("fc_selected_product");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.id === productId) return parsed;
        }
      } catch {}
      return null;
    },
    [initialProducts]
  );

  const [userMobile, setUserMobile] = useState("8726275466");
  const [cartCount, setCartCount] = useState(0);

  // Stamp initial history entry so in-app back navigation knows when it can safely call window.history.back()
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof window.history.state?.__fcIdx !== "number") {
      window.history.replaceState(
        { ...(window.history.state || {}), __fcIdx: 0 },
        "",
        window.location.href
      );
    }
  }, []);

  // Load user details, store mode, and initial cart count from database & storage
  useEffect(() => {
    let currentMode: "retail" | "wholesale" = "retail";
    try {
      const liveUrlMode =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("mode")
          : null;
      const urlMode = liveUrlMode || searchParams?.get("mode");
      if (urlMode === "wholesale") {
        setStoreMode("wholesale");
        currentMode = "wholesale";
        localStorage.setItem("fc_store_mode", "wholesale");
      } else {
        // Any first visit or direct visit to domain MUST strictly default to retail portal
        setStoreMode("retail");
        currentMode = "retail";
        localStorage.setItem("fc_store_mode", "retail");
      }

      if (searchParams?.get("login") === "true") {
        setIsWholesaleLoginOpen(true);
      }

      setIsWholesaleLoggedIn(isUserLoggedIn("wholesale"));
      setIsRetailLoggedIn(isUserLoggedIn("retail"));

      const mobile =
        currentMode === "wholesale"
          ? localStorage.getItem("fc_wholesale_mobile")
          : localStorage.getItem("fc_retail_email") ||
            localStorage.getItem("fc_retail_mobile") ||
            localStorage.getItem("fc_user_email") ||
            localStorage.getItem("fc_user_mobile");
      if (mobile) setUserMobile(mobile);

      setCartCount(getCartCount(currentMode));
    } catch {
      // ignore
    }

    // Sync from server database for both modes
    fetchCartFromServer("wholesale").catch(console.error);
    fetchCartFromServer("retail").catch(console.error);

    const handleCartUpdate = (e?: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const targetMode = detail?.mode || storeMode;
      if (targetMode === storeMode || !detail?.mode) {
        setCartCount(getCartCount(storeMode));
      }
    };

    const handleAuthChange = () => {
      try {
        setIsWholesaleLoggedIn(isUserLoggedIn("wholesale"));
        setIsRetailLoggedIn(isUserLoggedIn("retail"));

        const mobile =
          storeMode === "wholesale"
            ? localStorage.getItem("fc_wholesale_mobile")
            : localStorage.getItem("fc_retail_email") ||
              localStorage.getItem("fc_retail_mobile") ||
              localStorage.getItem("fc_user_email") ||
              localStorage.getItem("fc_user_mobile");
        if (mobile) setUserMobile(mobile);
      } catch {}
    };

    window.addEventListener("cart_updated", handleCartUpdate);
    window.addEventListener("wholesale_auth_changed", handleAuthChange);
    window.addEventListener("retail_auth_changed", handleAuthChange);
    window.addEventListener("storage", handleCartUpdate);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      window.removeEventListener("cart_updated", handleCartUpdate);
      window.removeEventListener("wholesale_auth_changed", handleAuthChange);
      window.removeEventListener("retail_auth_changed", handleAuthChange);
      window.removeEventListener("storage", handleCartUpdate);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, [storeMode]);

  const handleSwitchStoreMode = (mode: "retail" | "wholesale") => {
    setStoreMode(mode);
    setCartCount(getCartCount(mode));
    try {
      localStorage.setItem("fc_store_mode", mode);
    } catch {}
    if (typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      if (mode === "wholesale") {
        currentUrl.searchParams.set("mode", "wholesale");
      } else {
        currentUrl.searchParams.delete("mode");
      }
      window.history.replaceState(
        { ...(window.history.state || {}) },
        "",
        currentUrl.toString()
      );
    }
  };

  const resolveViewFromUrl = useCallback(
    (params: Pick<URLSearchParams, "get"> | null | undefined, pathname?: string) => {
      const currentTabParam = params?.get("tab");
      const currentId = params?.get("id");
      const currentCat = params?.get("cat");

      if (currentId || currentTabParam === "product") {
        return {
          tab: "product" as const,
          category: currentCat || null,
          productId: currentId || null,
        };
      }
      if (currentTabParam === "categories" || (!currentTabParam && pathname === "/categories")) {
        return { tab: "categories" as const, category: null, productId: null };
      }
      if (currentTabParam === "shop") {
        return { tab: "shop" as const, category: currentCat || null, productId: null };
      }
      if (currentTabParam === "cart") {
        return { tab: "cart" as const, category: null, productId: null };
      }
      if (currentTabParam === "account") {
        return { tab: "account" as const, category: null, productId: null };
      }
      return { tab: "home" as const, category: null, productId: null };
    },
    []
  );

  // Sync tab with URL searchParams changes
  useEffect(() => {
    const pathname = typeof window !== "undefined" ? window.location.pathname : undefined;
    const resolved = resolveViewFromUrl(searchParams, pathname);
    setTab(resolved.tab);
    if (resolved.tab === "shop") {
      setSelectedCategory(resolved.category);
    }
    if (resolved.tab === "product" && resolved.productId) {
      const found = findProductById(resolved.productId);
      if (found) setSelectedProduct(found);
    }
  }, [searchParams, resolveViewFromUrl, findProductById]);

  // Sync state immediately on browser back/forward (popstate)
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const urlMode = params.get("mode") === "wholesale" ? "wholesale" : "retail";
      setStoreMode(urlMode);

      const resolved = resolveViewFromUrl(params, window.location.pathname);
      setTab(resolved.tab);
      if (resolved.tab === "shop") {
        setSelectedCategory(resolved.category);
      }
      if (resolved.tab === "product" && resolved.productId) {
        const found = findProductById(resolved.productId);
        if (found) setSelectedProduct(found);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [resolveViewFromUrl, findProductById]);

  const buildTabUrl = (params: Record<string, string>) => {
    const search = new URLSearchParams();
    if (storeMode === "wholesale") {
      search.set("mode", "wholesale");
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value) search.set(key, value);
    });
    const qs = search.toString();
    return qs ? `/home?${qs}` : "/home";
  };

  const pushTabHistory = (nextUrl: string) => {
    if (typeof window === "undefined") return;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl === nextUrl) return;
    const currentIdx =
      typeof window.history.state?.__fcIdx === "number" ? window.history.state.__fcIdx : 0;
    window.history.pushState({ __fcIdx: currentIdx + 1 }, "", nextUrl);
  };

  // Seamless in-place tab navigation handlers
  const goToHome = () => {
    startTransition(() => {
      setTab("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
      pushTabHistory(buildTabUrl({}));
    });
  };

  const goToCategories = () => {
    startTransition(() => {
      setTab("categories");
      window.scrollTo({ top: 0, behavior: "smooth" });
      pushTabHistory(buildTabUrl({ tab: "categories" }));
    });
  };

  const goToShop = (catName?: string | null) => {
    startTransition(() => {
      const category = typeof catName === "string" && catName.trim() ? catName.trim() : null;
      setSelectedCategory(category);
      setTab("shop");
      window.scrollTo({ top: 0, behavior: "smooth" });
      const url = category
        ? buildTabUrl({ tab: "shop", cat: category })
        : buildTabUrl({ tab: "shop" });
      pushTabHistory(url);
    });
  };

  const goToCart = () => {
    startTransition(() => {
      setTab("cart");
      window.scrollTo({ top: 0, behavior: "smooth" });
      pushTabHistory(buildTabUrl({ tab: "cart" }));
    });
  };

  const goToAccount = () => {
    startTransition(() => {
      setTab("account");
      window.scrollTo({ top: 0, behavior: "smooth" });
      pushTabHistory(buildTabUrl({ tab: "account" }));
    });
  };

  const goToProduct = (product: Product) => {
    startTransition(() => {
      if (product?.id) {
        visitedProductsRef.current.set(product.id, product);
      }
      setSelectedProduct(product);
      setTab("product");
      window.scrollTo({ top: 0, behavior: "smooth" });
      try {
        localStorage.setItem("fc_selected_product", JSON.stringify(product));
      } catch {}
      pushTabHistory(buildTabUrl({ tab: "product", id: product.id }));
    });
  };

  const goBack = (fallbackTab: "home" | "shop" = "home") => {
    if (typeof window !== "undefined") {
      const idx = window.history.state?.__fcIdx;
      if (typeof idx === "number" && idx > 0) {
        window.history.back();
        return;
      }
    }
    if (fallbackTab === "shop") {
      goToShop(selectedCategory);
    } else {
      goToHome();
    }
  };

  const handleSignOut = () => {
    try {
      if (storeMode === "wholesale") {
        localStorage.removeItem("fc_wholesale_logged_in");
        localStorage.removeItem("fc_wholesale_mobile");
        localStorage.removeItem("fc_wholesale_company");
        window.dispatchEvent(new Event("wholesale_auth_changed"));
        setIsWholesaleLoggedIn(false);
      } else {
        localStorage.removeItem("fc_retail_logged_in");
        localStorage.removeItem("fc_user_logged_in");
        localStorage.removeItem("fc_retail_email");
        localStorage.removeItem("fc_retail_mobile");
        localStorage.removeItem("fc_user_mobile");
        localStorage.removeItem("fc_user_name");
        localStorage.removeItem("fc_user_email");
        window.dispatchEvent(new Event("retail_auth_changed"));
        setIsRetailLoggedIn(false);
      }
    } catch {}
    goToHome();
  };

  const [pendingCartProduct, setPendingCartProduct] = useState<{
    product: Product;
    quantity: number;
  } | null>(null);

  const openRetailLogin = (productToBuy?: Product | null, quantity = 1) => {
    if (productToBuy) {
      setPendingCartProduct({ product: productToBuy, quantity });
    } else {
      setPendingCartProduct(null);
    }
    setRetailAuthMode("login");
    setIsRetailLoginOpen(true);
  };

  const openRetailRegister = (productToBuy?: Product | null, quantity = 1) => {
    if (productToBuy) {
      setPendingCartProduct({ product: productToBuy, quantity });
    } else {
      setPendingCartProduct(null);
    }
    setRetailAuthMode("register");
    setIsRetailLoginOpen(true);
  };

  return (
    <>
      <NavigationDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        storeMode={storeMode}
        onSwitchStoreMode={handleSwitchStoreMode}
        isWholesaleLoggedIn={isWholesaleLoggedIn}
        isRetailLoggedIn={isRetailLoggedIn}
        onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
        onNavigateHome={goToHome}
        onNavigateShop={goToShop}
        onNavigateCart={goToCart}
        onNavigateAccount={goToAccount}
        onOpenAboutUs={() => setIsAboutUsOpen(true)}
        onOpenCategories={goToCategories}
        onSignOut={handleSignOut}
        cartCount={cartCount}
      />

      <WholesaleLoginModal
        isOpen={isWholesaleLoginOpen}
        onClose={() => setIsWholesaleLoginOpen(false)}
        onSuccess={(mob) => {
          setIsWholesaleLoggedIn(true);
          setUserMobile(mob);
        }}
      />

      <RetailLoginModal
        isOpen={isRetailLoginOpen}
        onClose={() => {
          setIsRetailLoginOpen(false);
          setPendingCartProduct(null);
        }}
        initialMode={retailAuthMode}
        onSuccess={(identifier) => {
          setIsRetailLoggedIn(true);
          setIsRetailLoginOpen(false);
          setUserMobile(identifier);
          try {
            window.dispatchEvent(new Event("retail_auth_changed"));
          } catch {}

          if (pendingCartProduct) {
            const { items } = addToCartByMode(
              pendingCartProduct.product,
              "retail",
              pendingCartProduct.quantity
            );
            setCartCount(items.reduce((s: number, i: OrderItem) => s + i.quantity, 0));
            setPendingCartProduct(null);
            // Go to checkout page immediately
            goToCart();
          }
        }}
      />

      <AboutUsModal
        isOpen={isAboutUsOpen}
        onClose={() => setIsAboutUsOpen(false)}
        settings={settings}
      />

      <CategoriesModal
        isOpen={isCategoriesOpen}
        onClose={() => setIsCategoriesOpen(false)}
        categories={initialCategories}
        onSelectCategory={goToShop}
      />

      {/* WHOLESALE ACCESS GATE: If in wholesale mode and not logged in as approved partner */}
      {storeMode === "wholesale" && !isWholesaleLoggedIn ? (
        <WholesaleGateScreen
          onSuccess={(mob) => {
            setIsWholesaleLoggedIn(true);
            if (mob) setUserMobile(mob);
            setCartCount(getCartCount("wholesale"));
          }}
          onReturnToRetail={() => handleSwitchStoreMode("retail")}
        />
      ) : (
        <>
          {tab === "categories" && (
            <CategoriesScreen
              products={visibleProducts}
              categories={initialCategories}
              cartCount={cartCount}
              storeMode={storeMode}
              settings={settings}
              onSwitchStoreMode={handleSwitchStoreMode}
              isWholesaleLoggedIn={isWholesaleLoggedIn}
              isRetailLoggedIn={isRetailLoggedIn}
              onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
              onOpenRetailLogin={openRetailLogin}
              onOpenRetailRegister={openRetailRegister}
              onOpenAboutUs={() => setIsAboutUsOpen(true)}
              onNavigateHome={goToHome}
              onNavigateShop={goToShop}
              onNavigateCart={goToCart}
              onNavigateAccount={goToAccount}
              onNavigateCategories={goToCategories}
              onSelectProduct={goToProduct}
              onSelectCategory={goToShop}
              onSignOut={handleSignOut}
              onOpenMenu={() => setIsMenuOpen(true)}
              onBack={() => goBack("home")}
            />
          )}

          {tab === "shop" && (
            <ShopScreen
              products={visibleProducts}
              categories={initialCategories}
              cartCount={cartCount}
              selectedCategory={selectedCategory}
              storeMode={storeMode}
              settings={settings}
              onSwitchStoreMode={handleSwitchStoreMode}
              isWholesaleLoggedIn={isWholesaleLoggedIn}
              isRetailLoggedIn={isRetailLoggedIn}
              onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
              onOpenRetailLogin={openRetailLogin}
              onOpenRetailRegister={openRetailRegister}
              onOpenAboutUs={() => setIsAboutUsOpen(true)}
              onNavigateHome={goToHome}
              onNavigateCart={goToCart}
              onNavigateAccount={goToAccount}
              onNavigateCategories={goToCategories}
              onSelectProduct={goToProduct}
              onSelectCategory={goToShop}
              onSignOut={handleSignOut}
              onOpenMenu={() => setIsMenuOpen(true)}
            />
          )}

          {tab === "cart" && (
            <CartScreen
              userMobile={userMobile}
              categories={initialCategories}
              products={visibleProducts}
              storeMode={storeMode}
              settings={settings}
              onSwitchStoreMode={handleSwitchStoreMode}
              isWholesaleLoggedIn={isWholesaleLoggedIn}
              isRetailLoggedIn={isRetailLoggedIn}
              onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
              onNavigateHome={goToHome}
              onNavigateShop={goToShop}
              onNavigateAccount={goToAccount}
              onNavigateCategories={goToCategories}
              onSelectCategory={goToShop}
              onSelectProduct={goToProduct}
              onSignOut={handleSignOut}
              onBack={() => goBack("shop")}
            />
          )}

          {tab === "account" && (
            <AccountScreen
              userMobile={userMobile}
              categories={initialCategories}
              cartCount={cartCount}
              storeMode={storeMode}
              onSwitchStoreMode={handleSwitchStoreMode}
              isWholesaleLoggedIn={isWholesaleLoggedIn}
              isRetailLoggedIn={isRetailLoggedIn}
              onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
              onOpenRetailLogin={openRetailLogin}
              onOpenRetailRegister={openRetailRegister}
              onNavigateHome={goToHome}
              onNavigateShop={goToShop}
              onNavigateCart={goToCart}
              onNavigateCategories={goToCategories}
              onSelectProduct={goToProduct}
              onSelectCategory={goToShop}
              onSignOut={handleSignOut}
              onBack={() => goBack("home")}
            />
          )}

      {tab === "product" && (
        <ProductDetailsScreen
          product={selectedProduct}
          allProducts={visibleProducts}
          categories={initialCategories}
          cartCount={cartCount}
          storeMode={storeMode}
          settings={settings}
          onSwitchStoreMode={handleSwitchStoreMode}
          isWholesaleLoggedIn={isWholesaleLoggedIn}
          isRetailLoggedIn={isRetailLoggedIn}
          onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
          onOpenRetailLogin={openRetailLogin}
          onNavigateHome={goToHome}
          onNavigateShop={goToShop}
          onNavigateCart={goToCart}
          onNavigateAccount={goToAccount}
          onNavigateCategories={goToCategories}
          onSelectProduct={goToProduct}
          onSelectCategory={goToShop}
          onSignOut={handleSignOut}
          onBack={() => goBack("shop")}
        />
      )}

      {tab === "home" && (
        <HomeScreen
          products={visibleProducts}
          categories={initialCategories}
          cartCount={cartCount}
          storeMode={storeMode}
          settings={settings}
          onSwitchStoreMode={handleSwitchStoreMode}
          isWholesaleLoggedIn={isWholesaleLoggedIn}
          isRetailLoggedIn={isRetailLoggedIn}
          onOpenWholesaleLogin={() => setIsWholesaleLoginOpen(true)}
          onOpenRetailLogin={openRetailLogin}
          onOpenRetailRegister={openRetailRegister}
          onOpenAboutUs={() => setIsAboutUsOpen(true)}
          onNavigateShop={goToShop}
          onNavigateCart={goToCart}
          onNavigateAccount={goToAccount}
          onNavigateCategories={goToCategories}
          onSelectProduct={goToProduct}
          onSelectCategory={goToShop}
          onSignOut={handleSignOut}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
      )}
        </>
      )}
    </>
  );
}
