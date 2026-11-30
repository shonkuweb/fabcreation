"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Lock,
  MapPin,
  Package,
  Layers,
  ShoppingBag,
  TrendingUp,
  Plus,
  Trash2,
  Edit2,
  X,
  Menu,
  Upload,
  CheckCircle,
  Clock,
  Truck,
  CheckCheck,
  LogOut,
  Eye,
  EyeOff,
  Search,
  Users,
  User,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Instagram,
  Mail,
  Building2,
  Phone,
  AlertCircle,
  Crown,
  Sliders,
  Sparkles,
  Megaphone,
  Image as ImageIcon,
  Save,
  FileText,
  RefreshCw,
  Video,
  Film,
  Calendar,
} from "lucide-react";
import type { Product, Category, Order, WholesaleApplication, RetailUser } from "@/lib/db";
import { matchesOrderFilter } from "@/lib/orderSearch";
import { type StoreSettings, defaultSettings } from "@/lib/settings";
import AboutUsModal from "@/components/AboutUsModal";

const R2_BASE = "https://pub-ce8688bc6c654bcfb99716f7c9373bcd.r2.dev/fab-creations";
const LOGO_R2_URL = `${R2_BASE}/brand-logo.png`;

export default function AdminPage() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Active Admin Tab: "overview" | "products" | "categories" | "orders" | "requests" | "settings"
  const [activeTab, setActiveTab] = useState<
    "overview" | "products" | "categories" | "orders" | "requests" | "settings"
  >("products");

  // Settings State
  const [settings, setSettings] = useState<StoreSettings>({ ...defaultSettings });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [isDraggingHero, setIsDraggingHero] = useState(false);
  const [settingsPreviewMode, setSettingsPreviewMode] = useState<"retail" | "wholesale">("retail");
  const [isAboutUsPreviewOpen, setIsAboutUsPreviewOpen] = useState(false);
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);

  // Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [adminOrdersTab, setAdminOrdersTab] = useState<"wholesale" | "retail">("wholesale");
  const [accountRequests, setAccountRequests] = useState<WholesaleApplication[]>([]);
  const [retailUsers, setRetailUsers] = useState<RetailUser[]>([]);
  const [usersSubTab, setUsersSubTab] = useState<"wholesale" | "retail">("wholesale");
  const [requestFilter, setRequestFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [requestSearch, setRequestSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderDateFilter, setOrderDateFilter] = useState("");

  // Product Modal (Add/Edit)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    price: "",
    retailPrice: "",
    wholesalePrice: "",
    channel: "both" as "both" | "wholesale" | "retail",
    category: "",
    image: "",
    images: [] as string[],
    video: "",
    description: "",
    wholesaleMinQty: "1",
    stock: "10",
    subtitle: "Long Lasting",
    metal: "Stainless Steel",
    target: "Women",
    occasion: "Daily Wear",
    featured: true,
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);

  // New Category input
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryImage, setNewCategoryImage] = useState("");
  const [isUploadingCategoryImage, setIsUploadingCategoryImage] = useState(false);
  const categoryFileInputRef = useRef<HTMLInputElement | null>(null);
  const [updatingCatId, setUpdatingCatId] = useState<string | null>(null);
  // Password change state
  const [passwordChange, setPasswordChange] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Dynamic Metal Type & Use Case addition state
  const [isAddingMetal, setIsAddingMetal] = useState(false);
  const [newMetalInput, setNewMetalInput] = useState("");
  const [isAddingUseCase, setIsAddingUseCase] = useState(false);
  const [newUseCaseInput, setNewUseCaseInput] = useState("");
  const [settingsNewMetal, setSettingsNewMetal] = useState("");
  const [settingsNewUseCase, setSettingsNewUseCase] = useState("");

  const availableMetalTypes = React.useMemo(() => {
    const fromSettings = Array.isArray(settings.metalTypes) && settings.metalTypes.length > 0
      ? settings.metalTypes
      : (defaultSettings.metalTypes || []);
    const fromProducts = products.map((p) => p.metal).filter(Boolean);
    const current = productForm.metal ? [productForm.metal] : [];
    return Array.from(new Set([...fromSettings, ...fromProducts, ...current].filter(Boolean)));
  }, [settings.metalTypes, products, productForm.metal]);

  const availableUseCases = React.useMemo(() => {
    const fromSettings = Array.isArray(settings.useCases) && settings.useCases.length > 0
      ? settings.useCases
      : (defaultSettings.useCases || []);
    const fromProducts = products.map((p) => p.occasion).filter(Boolean);
    const current = productForm.occasion ? [productForm.occasion] : [];
    return Array.from(new Set([...fromSettings, ...fromProducts, ...current].filter(Boolean)));
  }, [settings.useCases, products, productForm.occasion]);

  const handleAddNewMetal = async () => {
    const trimmed = newMetalInput.trim();
    if (!trimmed) {
      setIsAddingMetal(false);
      return;
    }
    const currentList = Array.isArray(settings.metalTypes) && settings.metalTypes.length > 0
      ? settings.metalTypes
      : (defaultSettings.metalTypes || []);
    const updated = Array.from(new Set([...currentList, trimmed]));
    const updatedSettings = { ...settings, metalTypes: updated };
    setSettings(updatedSettings);
    setProductForm((prev) => ({ ...prev, metal: trimmed }));
    setNewMetalInput("");
    setIsAddingMetal(false);
    showNotification(`Added "${trimmed}" to metal types!`);

    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metalTypes: updated }),
      });
    } catch (e) {
      console.warn("Failed to persist new metal type:", e);
    }
  };

  const handleAddNewUseCase = async () => {
    const trimmed = newUseCaseInput.trim();
    if (!trimmed) {
      setIsAddingUseCase(false);
      return;
    }
    const currentList = Array.isArray(settings.useCases) && settings.useCases.length > 0
      ? settings.useCases
      : (defaultSettings.useCases || []);
    const updated = Array.from(new Set([...currentList, trimmed]));
    const updatedSettings = { ...settings, useCases: updated };
    setSettings(updatedSettings);
    setProductForm((prev) => ({ ...prev, occasion: trimmed }));
    setNewUseCaseInput("");
    setIsAddingUseCase(false);
    showNotification(`Added "${trimmed}" to use cases!`);

    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useCases: updated }),
      });
    } catch (e) {
      console.warn("Failed to persist new use case:", e);
    }
  };

  const handleRemoveMetalType = async (itemToRemove: string) => {
    const currentList = Array.isArray(settings.metalTypes) && settings.metalTypes.length > 0
      ? settings.metalTypes
      : (defaultSettings.metalTypes || []);
    const updated = currentList.filter((m) => m !== itemToRemove);
    const updatedSettings = { ...settings, metalTypes: updated };
    setSettings(updatedSettings);
    showNotification(`Removed "${itemToRemove}" from metal types`);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metalTypes: updated }),
      });
    } catch (e) {
      console.warn("Failed to remove metal type:", e);
    }
  };

  const handleRemoveUseCase = async (itemToRemove: string) => {
    const currentList = Array.isArray(settings.useCases) && settings.useCases.length > 0
      ? settings.useCases
      : (defaultSettings.useCases || []);
    const updated = currentList.filter((u) => u !== itemToRemove);
    const updatedSettings = { ...settings, useCases: updated };
    setSettings(updatedSettings);
    showNotification(`Removed "${itemToRemove}" from use cases`);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useCases: updated }),
      });
    } catch (e) {
      console.warn("Failed to remove use case:", e);
    }
  };

  const handleSettingsAddMetal = async () => {
    const trimmed = settingsNewMetal.trim();
    if (!trimmed) return;
    const currentList = Array.isArray(settings.metalTypes) && settings.metalTypes.length > 0
      ? settings.metalTypes
      : (defaultSettings.metalTypes || []);
    const updated = Array.from(new Set([...currentList, trimmed]));
    const updatedSettings = { ...settings, metalTypes: updated };
    setSettings(updatedSettings);
    setSettingsNewMetal("");
    showNotification(`Added "${trimmed}" to metal types!`);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metalTypes: updated }),
      });
    } catch (e) {
      console.warn("Failed to persist new metal type:", e);
    }
  };

  const handleSettingsAddUseCase = async () => {
    const trimmed = settingsNewUseCase.trim();
    if (!trimmed) return;
    const currentList = Array.isArray(settings.useCases) && settings.useCases.length > 0
      ? settings.useCases
      : (defaultSettings.useCases || []);
    const updated = Array.from(new Set([...currentList, trimmed]));
    const updatedSettings = { ...settings, useCases: updated };
    setSettings(updatedSettings);
    setSettingsNewUseCase("");
    showNotification(`Added "${trimmed}" to use cases!`);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useCases: updated }),
      });
    } catch (e) {
      console.warn("Failed to persist new use case:", e);
    }
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const switchTab = (tab: "overview" | "products" | "categories" | "orders" | "requests" | "settings") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", url.toString());
    }
  };

  // Verify admin session with server on page load
  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const data = await res.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
          sessionStorage.setItem("fc_admin_auth", "true");
          fetchData();
        } else {
          setIsAuthenticated(false);
          sessionStorage.removeItem("fc_admin_auth");
        }
      } catch {
        setIsAuthenticated(false);
        sessionStorage.removeItem("fc_admin_auth");
      }
    };
    verifyAuth();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab") || window.location.hash.replace("#", "");
      if (
        tabParam &&
        ["overview", "products", "categories", "orders", "requests", "settings"].includes(tabParam)
      ) {
        setActiveTab(tabParam as any);
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setAuthError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });

      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem("fc_admin_auth", "true");
        fetchData();
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const tabParam = params.get("tab") || window.location.hash.replace("#", "");
          if (
            tabParam &&
            ["overview", "products", "categories", "orders", "requests", "settings"].includes(tabParam)
          ) {
            setActiveTab(tabParam as any);
          }
        }
      } else {
        setAuthError("Incorrect password. Please try again.");
      }
    } catch {
      setAuthError("Authentication request failed.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setIsAuthenticated(false);
    sessionStorage.removeItem("fc_admin_auth");
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, ordRes, reqRes, retRes, setRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/wholesale-requests", { cache: "no-store" }),
        fetch("/api/retail-users", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);

      const [prodData, catData, ordData, reqData, retData, setData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
        ordRes.json(),
        reqRes.json(),
        retRes.json(),
        setRes.json(),
      ]);

      if (prodData.success && Array.isArray(prodData.products)) {
        setProducts(prodData.products);
      }
      if (catData.success && Array.isArray(catData.categories)) {
        setCategories(catData.categories);
        if (!productForm.category && catData.categories.length > 0) {
          setProductForm((prev) => ({ ...prev, category: catData.categories[0].name }));
        }
      }
      if (ordData.success && Array.isArray(ordData.orders)) {
        setOrders(ordData.orders);
      }
      if (reqData.success && Array.isArray(reqData.requests)) {
        setAccountRequests(reqData.requests);
      }
      if (retData.success && Array.isArray(retData.users)) {
        setRetailUsers(retData.users);
      }
      if (setData.success && setData.settings) {
        setSettings(setData.settings);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Wholesale Requests Actions
  const handleApproveRequest = async (id: string) => {
    try {
      const res = await fetch(`/api/wholesale-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      });
      const d = await res.json();
      if (d.success) {
        setAccountRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: "approved" } : r))
        );
        showNotification("Wholesale account approved! User can now log in.");
      } else {
        showNotification(d.error || "Failed to approve account.");
      }
    } catch {
      showNotification("Failed to approve account.");
    }
  };

  const handleRejectRequest = async (id: string) => {
    const reason = window.prompt("Reason for rejection (optional):", "Business verification required") || "";
    try {
      const res = await fetch(`/api/wholesale-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected", reason }),
      });
      const d = await res.json();
      if (d.success) {
        setAccountRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: "rejected", rejectionReason: reason } : r))
        );
        showNotification("Wholesale account request rejected.");
      } else {
        showNotification(d.error || "Failed to reject account.");
      }
    } catch {
      showNotification("Failed to reject account.");
    }
  };

  const handleDeleteRequest = async (id: string) => {
    if (!confirm("Are you sure you want to delete this account request?")) return;
    try {
      const res = await fetch(`/api/wholesale-requests/${id}`, {
        method: "DELETE",
      });
      const d = await res.json();
      if (d.success) {
        setAccountRequests((prev) => prev.filter((r) => r.id !== id));
        showNotification("Account request deleted.");
      }
    } catch {
      showNotification("Failed to delete request.");
    }
  };

  // Multi-Image Upload to R2 (up to 4 photos)
  const processImageFiles = async (files: FileList | File[]) => {
    const rawFiles = Array.from(files).filter((f) => f && f.type.startsWith("image/"));
    if (rawFiles.length === 0) {
      alert("Please upload valid image files (PNG, JPG, WebP, etc.)");
      return;
    }

    const currentImages = productForm.images && productForm.images.length > 0
      ? productForm.images
      : (productForm.image ? [productForm.image] : []);

    const availableSlots = 4 - currentImages.length;
    if (availableSlots <= 0) {
      alert("Maximum 4 product photos allowed. Please delete a photo before adding more.");
      return;
    }

    const filesToUpload = rawFiles.slice(0, availableSlots);
    setIsUploadingImage(true);
    const formData = new FormData();
    filesToUpload.forEach((f) => {
      formData.append("files", f);
    });

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.urls) && data.urls.length > 0) {
        const nextImages = [...currentImages, ...data.urls].slice(0, 4);
        setProductForm((prev) => ({
          ...prev,
          images: nextImages,
          image: nextImages[0] || "",
        }));
        showNotification(`Uploaded ${data.urls.length} product photo(s) to Cloudflare R2!`);
      } else if (data.success && data.url) {
        const nextImages = [...currentImages, data.url].slice(0, 4);
        setProductForm((prev) => ({
          ...prev,
          images: nextImages,
          image: nextImages[0] || "",
        }));
        showNotification("Product photo uploaded & optimized!");
      } else {
        alert("Image upload failed: " + (data.message || "Unknown error"));
      }
    } catch {
      alert("Error uploading image(s)");
    } finally {
      setIsUploadingImage(false);
      setIsDraggingImage(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processImageFiles(files);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = (index: number) => {
    const currentImages = productForm.images && productForm.images.length > 0
      ? productForm.images
      : (productForm.image ? [productForm.image] : []);
    const nextImages = currentImages.filter((_, idx) => idx !== index);
    setProductForm((prev) => ({
      ...prev,
      images: nextImages,
      image: nextImages[0] || "",
    }));
  };

  const handleSetCoverPhoto = (index: number) => {
    const currentImages = [...(productForm.images || (productForm.image ? [productForm.image] : []))];
    if (index > 0 && index < currentImages.length) {
      const [chosen] = currentImages.splice(index, 1);
      currentImages.unshift(chosen);
      setProductForm((prev) => ({
        ...prev,
        images: currentImages,
        image: currentImages[0] || "",
      }));
      showNotification("Set as primary cover photo!");
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingImage(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    if (!isDraggingImage) setIsDraggingImage(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingImage(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingImage(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processImageFiles(files);
    }
  };

  // Helper to validate video duration and aspect ratio
  const checkVideoDurationAndRatio = (
    file: File
  ): Promise<{ duration: number; isSquare: boolean; width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        const duration = video.duration;
        const width = video.videoWidth;
        const height = video.videoHeight;
        const ratio = width / (height || 1);
        const isSquare = Math.abs(ratio - 1) < 0.15; // roughly 1:1
        resolve({ duration, isSquare, width, height });
      };
      video.onerror = () => {
        window.URL.revokeObjectURL(video.src);
        reject(new Error("Unable to read video file metadata."));
      };
      video.src = URL.createObjectURL(file);
    });
  };

  // 1:1 Video Upload to R2 with duration & size checks
  const processVideoFile = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("video/") && !/\.(mp4|webm|mov|m4v)$/i.test(file.name)) {
      alert("Please upload a video file (.mp4, .webm, or .mov)");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      alert(`Video file is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please keep it under 15MB.`);
      return;
    }

    try {
      const { duration, isSquare, width, height } = await checkVideoDurationAndRatio(file);
      if (duration > 6.0) {
        alert(
          `Video is ${Math.round(duration)} seconds long. Product videos must be 5 seconds or less for instant looping. Please trim your video to 5s or less.`
        );
        return;
      }
      if (!isSquare) {
        showNotification(
          `Note: Video is ${width}x${height}. A 1:1 square ratio is recommended for best presentation.`
        );
      }
    } catch (metaErr) {
      console.warn("Could not check metadata client-side, proceeding with upload:", metaErr);
    }

    setIsUploadingVideo(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setProductForm((prev) => ({ ...prev, video: data.url }));
        showNotification("1:1 Video uploaded & linked to product!");
      } else {
        alert("Video upload failed: " + data.message);
      }
    } catch {
      alert("Error uploading video to Cloudflare R2");
    } finally {
      setIsUploadingVideo(false);
      setIsDraggingVideo(false);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processVideoFile(file);
    }
  };

  const handleVideoDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingVideo(true);
  };

  const handleVideoDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    if (!isDraggingVideo) setIsDraggingVideo(true);
  };

  const handleVideoDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingVideo(false);
  };

  const handleVideoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingVideo(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processVideoFile(files[0]);
    }
  };

  const handleRemoveVideo = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setProductForm((prev) => ({ ...prev, video: "" }));
    showNotification("Product video removed.");
  };

  // Hero Banner Image Upload to R2
  const processHeroImageFile = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file (PNG, JPG, WebP)");
      return;
    }

    setIsUploadingHero(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setSettings((prev) => ({ ...prev, heroBannerImage: data.url }));
        showNotification("Hero banner uploaded & optimized to Cloudflare R2!");
      } else {
        alert("Hero image upload failed: " + data.message);
      }
    } catch {
      alert("Error uploading hero image");
    } finally {
      setIsUploadingHero(false);
      setIsDraggingHero(false);
    }
  };

  const handleHeroImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processHeroImageFile(file);
    }
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        showNotification("Storefront settings updated successfully!");
      } else {
        alert("Failed to save settings: " + (data.message || "Unknown error"));
      }
    } catch {
      alert("Network error saving settings");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Change Admin Master Password
  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordChange.currentPassword || !passwordChange.newPassword || !passwordChange.confirmPassword) {
      alert("Please fill in all password fields.");
      return;
    }
    if (passwordChange.newPassword.length < 6) {
      alert("New password must be at least 6 characters long.");
      return;
    }
    if (passwordChange.newPassword !== passwordChange.confirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordChange),
      });
      const data = await res.json();
      if (data.success) {
        showNotification(data.message || "Admin password changed successfully!");
        setPasswordChange({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        alert(data.message || "Failed to update password.");
      }
    } catch {
      alert("Network error updating admin password. Please try again.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Save Product (Add or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalRetail = Number(productForm.retailPrice || productForm.price || 0);
    const finalWholesale = Number(productForm.wholesalePrice || productForm.price || 0);

    if (!productForm.name || (!finalRetail && !finalWholesale)) {
      alert("Please fill in Product Name and Pricing (Retail and/or Wholesale)");
      return;
    }

    const images = Array.isArray(productForm.images) ? productForm.images.filter(Boolean) : [];
    if (images.length === 0 && productForm.image) {
      images.push(productForm.image);
    }
    const primaryImage = images[0] || productForm.image || "";

    const payload = {
      ...productForm,
      image: primaryImage,
      images,
      description: productForm.description ? productForm.description.trim() : "",
      wholesaleMinQty: Math.max(1, Math.floor(Number(productForm.wholesaleMinQty) || 1)),
      retailPrice: finalRetail,
      wholesalePrice: finalWholesale,
      price: finalRetail || finalWholesale,
    };

    try {
      if (editingProduct) {
        // Update
        const res = await fetch(`/api/products/${editingProduct.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          showNotification(`Updated "${productForm.name}" successfully!`);
          setIsProductModalOpen(false);
          fetchData();
        }
      } else {
        // Create
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          showNotification(`Created "${productForm.name}" successfully!`);
          setIsProductModalOpen(false);
          fetchData();
        }
      }
    } catch {
      alert("Failed to save product");
    }
  };

  // Delete Product
  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showNotification(`Deleted "${name}"`);
        fetchData();
      }
    } catch {
      alert("Failed to delete product");
    }
  };

  // Open Edit Modal
  const handleEditProduct = (p: Product) => {
    setEditingProduct(p);
    const rPrice = p.retailPrice ?? p.price ?? "";
    const wPrice = p.wholesalePrice ?? p.price ?? "";
    const images = Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : (p.image ? [p.image] : []);

    setProductForm({
      name: p.name,
      sku: p.sku,
      price: String(rPrice || wPrice || ""),
      retailPrice: String(rPrice),
      wholesalePrice: String(wPrice),
      channel: p.channel || "both",
      category: p.category,
      image: p.image || images[0] || "",
      images,
      video: p.video || "",
      description: p.description || "",
      wholesaleMinQty: String(p.wholesaleMinQty || 1),
      stock: String(p.stock),
      subtitle: p.subtitle,
      metal: p.metal,
      target: p.target,
      occasion: p.occasion,
      featured: p.featured,
    });
    setIsAddingMetal(false);
    setIsAddingUseCase(false);
    setNewMetalInput("");
    setNewUseCaseInput("");
    setIsProductModalOpen(true);
  };

  // Open Add Modal
  const handleAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: "",
      sku: `${Math.floor(100 + Math.random() * 900)}`,
      price: "",
      retailPrice: "",
      wholesalePrice: "",
      channel: "both",
      category: categories[0]?.name || "",
      image: "",
      images: [],
      video: "",
      description: "",
      wholesaleMinQty: "1",
      stock: "10",
      subtitle: "Long Lasting",
      metal: availableMetalTypes[0] || "Stainless Steel",
      target: "Women",
      occasion: availableUseCases[0] || "Daily Wear",
      featured: true,
    });
    setIsAddingMetal(false);
    setIsAddingUseCase(false);
    setNewMetalInput("");
    setNewUseCaseInput("");
    setIsProductModalOpen(true);
  };

  // Category Thumbnail Upload
  const handleUploadCategoryThumbnail = async (file: File, targetCatId?: string) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file (PNG, JPG, WebP)");
      return;
    }

    if (targetCatId) {
      setUpdatingCatId(targetCatId);
    } else {
      setIsUploadingCategoryImage(true);
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.url) {
        if (targetCatId) {
          const patchRes = await fetch(`/api/categories/${targetCatId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: data.url }),
          });
          const patchData = await patchRes.json();
          if (patchData.success) {
            setCategories((prev) =>
              prev.map((c) => (c.id === targetCatId ? { ...c, image: data.url } : c))
            );
            showNotification("Category thumbnail updated!");
          } else {
            alert(patchData.message || "Failed to update category thumbnail");
          }
        } else {
          setNewCategoryImage(data.url);
          showNotification("Thumbnail uploaded for new category!");
        }
      } else {
        alert("Upload failed: " + (data.message || "Unknown error"));
      }
    } catch (err) {
      console.error("Category image upload error:", err);
      alert("Error uploading thumbnail image");
    } finally {
      setIsUploadingCategoryImage(false);
      setUpdatingCatId(null);
    }
  };

  // Add Category
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const catName = newCategoryName.trim();
    if (!catName) {
      alert("Please enter a category name");
      return;
    }

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catName, image: newCategoryImage }),
      });
      const data = await res.json();
      if (data.success && data.category) {
        showNotification(`Category "${catName}" added!`);
        setNewCategoryName("");
        setNewCategoryImage("");
        // Optimistic update
        setCategories((prev) => {
          if (prev.some((c) => c.name.toLowerCase() === catName.toLowerCase())) return prev;
          return [...prev, data.category];
        });
        fetchData();
      } else {
        alert(data.message || "Failed to add category");
      }
    } catch (err) {
      console.error("Add category error:", err);
      alert("Failed to add category. Please check connection.");
    }
  };

  // Delete Category
  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"?`)) return;

    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showNotification(`Deleted category "${name}"`);
        setCategories((prev) => prev.filter((c) => c.id !== id));
        fetchData();
      } else {
        alert(data.message || "Failed to delete category");
      }
    } catch (err) {
      console.error("Delete category error:", err);
      alert("Failed to delete category");
    }
  };

  // Update Order Status
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Order status updated to "${newStatus}"`);
        fetchData();
      }
    } catch {
      alert("Failed to update status");
    }
  };

  // Delete Order
  const handleDeleteOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Are you sure you want to delete order #${orderNumber}?`)) return;

    try {
      const res = await fetch(`/api/orders/${orderId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showNotification(`Order #${orderNumber} deleted`);
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        fetchData();
      } else {
        alert(data.message || "Failed to delete order");
      }
    } catch {
      alert("Failed to delete order");
    }
  };

  // Delete Retail User
  const handleDeleteRetailUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete customer "${userName}"?`)) return;

    try {
      const res = await fetch(`/api/retail-users?id=${userId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showNotification(`Customer "${userName}" deleted`);
        setRetailUsers((prev) => prev.filter((u) => u.id !== userId));
        fetchData();
      } else {
        alert(data.message || "Failed to delete customer");
      }
    } catch {
      alert("Failed to delete customer");
    }
  };

  // Total Revenue Calculation
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);

  // Filtered Products
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /* =================================================================== */
  /* 1. PASSWORD GATE (LOGIN SCREEN)                                     */
  /* =================================================================== */
  if (!isAuthenticated) {
    return (
      <main className="min-h-screen w-full bg-[#050505] text-white flex items-center justify-center p-4 select-none relative">
        {/* Subtle Ambient Gold Glow */}
        <div 
          className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] rounded-full opacity-20 blur-[120px]"
          style={{
            background: "radial-gradient(circle, rgba(229,169,60,0.5) 0%, transparent 70%)"
          }}
        />

        <div className="w-full max-w-[390px] bg-[#0d0d0d] border border-[#d69e3d] rounded-[24px] p-7 shadow-[0_12px_45px_rgba(0,0,0,0.85)] z-10 flex flex-col items-center">
          {/* Circular Logo */}
          <div className="w-[100px] h-[100px] relative rounded-full overflow-hidden mb-5">
            <Image
              src={LOGO_R2_URL}
              alt="Fab Creations Logo"
              width={110}
              height={110}
              priority
              unoptimized
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = "/images/logo.png";
              }}
              className="object-contain w-full h-full"
            />
          </div>

          <p className="text-[#e5a93c] text-[11px] font-semibold tracking-[0.2em] uppercase mb-1.5">
            ADMINISTRATOR ACCESS
          </p>
          <h1 className="text-white text-[22px] font-serif font-medium text-center mb-1">
            Fab Creations Portal
          </h1>
          <p className="text-[#8e8e93] text-[13px] text-center mb-6">
            Enter master password to manage your B2B store
          </p>

          <form onSubmit={handleLogin} className="w-full space-y-4">
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter admin password"
                autoFocus
                required
                className="w-full h-[50px] rounded-[14px] bg-[#141414] border border-[#e5a93c] px-4 pr-11 text-white text-[14.5px] outline-none focus:ring-1 focus:ring-[#f5c767]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8e8e93] hover:text-[#e5a93c] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {authError && (
              <p className="text-rose-400 text-xs text-center font-medium">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full h-[50px] rounded-[14px] bg-gradient-to-r from-[#e5a93c] to-[#f5c767] hover:brightness-105 active:scale-[0.99] text-[#111111] font-semibold text-[14.5px] flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-75"
            >
              <Lock className="w-4 h-4" />
              <span>{isLoggingIn ? "Verifying..." : "Enter Admin Panel"}</span>
            </button>
          </form>

          <p className="text-[#666666] text-xs text-center mt-6">
            Default Password: <code className="text-[#e5a93c]">admin@fab2026</code>
          </p>
        </div>
      </main>
    );
  }

  /* =================================================================== */
  /* 2. AUTHENTICATED ADMIN DASHBOARD                                   */
  /* =================================================================== */
  return (
    <div className="min-h-screen w-full bg-[#050505] text-white select-none">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2.5 bg-[#171207] border border-[#e5a93c] text-[#f5c767] text-xs font-medium rounded-xl shadow-2xl animate-fade-in flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-[#e5a93c]" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#080808]/95 backdrop-blur-md border-b border-[#1f1f1f] px-4 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-xl bg-[#141414] border border-[#2a2a2a] text-[#e5a93c] hover:bg-[#1f170b] transition-all cursor-pointer shadow-sm active:scale-95"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 relative rounded-full overflow-hidden shrink-0">
            <Image
              src={LOGO_R2_URL}
              alt="Fab Creations"
              width={40}
              height={40}
              unoptimized
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = "/images/logo.png";
              }}
              className="object-contain w-full h-full"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-white text-[15px] font-serif font-medium leading-tight">
                Fab Creations Admin
              </h2>
              {/* Active Tab indicator badge for mobile */}
              <span className="md:hidden text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#1c160c] border border-[#e5a93c]/50 text-[#e5a93c] capitalize">
                {activeTab}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#22c55e]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
              <span>Store Database Synced</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/home"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#333333] hover:border-[#e5a93c] text-xs text-[#a0a0a0] hover:text-[#e5a93c] transition-colors"
          >
            <span>View Live Store</span>
            <span>↗</span>
          </a>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#2e2e2e] hover:border-rose-800 text-xs text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Side Drawer (Slides in from Left, covers full screen on mobile) */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-opacity duration-300 ${
          isMobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Backdrop Overlay */}
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/85 backdrop-blur-sm"
        />

        {/* Drawer Panel Sliding in from Left */}
        <div
          className={`relative w-full sm:max-w-md h-full bg-[#0a0a0a] border-r border-[#262626] flex flex-col justify-between p-5 shadow-2xl transition-transform duration-300 ease-out overflow-y-auto ${
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Top of Drawer */}
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#1c1c1c]">
              <div className="flex items-center gap-3">
                {/* Close button in top-left matching hamburger position */}
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 rounded-xl bg-[#171207] border border-[#e5a93c] text-[#e5a93c] hover:bg-[#e5a93c] hover:text-black transition-all cursor-pointer shadow-md active:scale-95"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 relative rounded-full overflow-hidden shrink-0">
                    <Image
                      src={LOGO_R2_URL}
                      alt="Fab Creations"
                      width={32}
                      height={32}
                      unoptimized
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/images/logo.png";
                      }}
                      className="object-contain w-full h-full"
                    />
                  </div>
                  <div>
                    <h3 className="text-white text-sm font-serif font-medium leading-tight">
                      Fab Creations Admin
                    </h3>
                    <span className="text-[10px] text-[#22c55e] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                      Synced
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-xs text-[#888] hover:text-white px-2.5 py-1 rounded-lg border border-[#222] bg-[#111] cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            {/* Current Active Tab Info Banner */}
            <div className="my-4 px-3.5 py-2 rounded-xl bg-[#141414] border border-[#222] flex items-center justify-between text-xs">
              <span className="text-[#888]">Current Active Tab:</span>
              <span className="font-semibold text-[#e5a93c] capitalize px-2.5 py-0.5 rounded-full bg-[#1c160c] border border-[#e5a93c]/40">
                {activeTab}
              </span>
            </div>

            {/* Navigation Tabs List */}
            <div className="space-y-2">
              {[
                { id: "products", label: "Products", icon: <Package className="w-4 h-4" /> },
                { id: "categories", label: "Categories", icon: <Layers className="w-4 h-4" /> },
                { id: "orders", label: "Orders", icon: <ShoppingBag className="w-4 h-4" /> },
                { id: "settings", label: "Store Settings", icon: <Sliders className="w-4 h-4" /> },
                { id: "requests", label: "Account Requests", icon: <Users className="w-4 h-4" /> },
                { id: "overview", label: "Store Overview", icon: <TrendingUp className="w-4 h-4" /> },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      switchTab(tab.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#1f1608] border border-[#e5a93c] text-[#e5a93c] shadow-lg shadow-[#e5a93c]/15 scale-[1.01]"
                        : "bg-[#111111] border border-[#222222] text-[#a0a0a0] hover:bg-[#181818] hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`p-2 rounded-xl transition-colors ${
                          isActive
                            ? "bg-[#e5a93c] text-black shadow-md"
                            : "bg-[#1c1c1c] text-[#8e8e93]"
                        }`}
                      >
                        {tab.icon}
                      </div>
                      <span className={`text-[14px] ${isActive ? "font-bold text-[#e5a93c]" : ""}`}>
                        {tab.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {tab.id === "products" && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1c1c1c] text-[#aaa]">
                          {products.length}
                        </span>
                      )}
                      {tab.id === "orders" && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1c1c1c] text-[#aaa]">
                          {orders.length}
                        </span>
                      )}
                      {tab.id === "requests" && (
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                            accountRequests.filter((r) => r.status === "pending").length > 0
                              ? "bg-amber-500/25 border border-amber-500/50 text-amber-300 animate-pulse"
                              : "bg-[#1c1c1c] text-[#aaa]"
                          }`}
                        >
                          {accountRequests.filter((r) => r.status === "pending").length > 0
                            ? `${accountRequests.filter((r) => r.status === "pending").length} new`
                            : accountRequests.length}
                        </span>
                      )}
                      {isActive && (
                        <span className="flex items-center gap-1 text-[11px] text-[#e5a93c] font-semibold bg-[#e5a93c]/15 px-2.5 py-0.5 rounded-full border border-[#e5a93c]/40">
                          Active
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drawer Footer Actions */}
          <div className="pt-4 border-t border-[#1c1c1c] space-y-2 mt-6">
            <a
              href="/home"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#141414] border border-[#282828] text-xs text-[#a0a0a0] hover:text-[#e5a93c] transition-colors"
            >
              <span className="flex items-center gap-2">
                <span>🏪 View Live Storefront</span>
              </span>
              <span>↗</span>
            </a>

            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-950/20 border border-red-900/40 text-xs text-rose-400 hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout from Admin</span>
            </button>

            <p className="text-center text-[10px] text-[#555] pt-1">
              Fab Creations Admin Panel
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {/* Navigation Tabs (Visible on desktop/tablet, hidden on mobile since hamburger menu is used) */}
        <div className="hidden md:flex flex-wrap items-center gap-2 border-b border-[#1c1c1c] pb-3 mb-6">
          {[
            { id: "products", label: "Products", icon: <Package className="w-4 h-4" /> },
            { id: "categories", label: "Categories", icon: <Layers className="w-4 h-4" /> },
            { id: "orders", label: "Orders", icon: <ShoppingBag className="w-4 h-4" /> },
            { id: "settings", label: "Settings", icon: <Sliders className="w-4 h-4" /> },
            { id: "requests", label: "Account Requests", icon: <Users className="w-4 h-4" /> },
            { id: "overview", label: "Overview", icon: <TrendingUp className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => switchTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-[#171207] border border-[#e5a93c] text-[#e5a93c] shadow-sm"
                  : "bg-[#0f0f0f] border border-[#222222] text-[#8e8e93] hover:text-white"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.id === "products" && (
                <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[#222] text-[#aaa]">
                  {products.length}
                </span>
              )}
              {tab.id === "orders" && (
                <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[#222] text-[#aaa]">
                  {orders.length}
                </span>
              )}
              {tab.id === "requests" && (
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full font-bold ${
                    accountRequests.filter((r) => r.status === "pending").length > 0
                      ? "bg-amber-500/25 border border-amber-500/50 text-amber-300 animate-pulse"
                      : "bg-[#222] text-[#aaa]"
                  }`}
                >
                  {accountRequests.filter((r) => r.status === "pending").length > 0
                    ? `${accountRequests.filter((r) => r.status === "pending").length} new`
                    : accountRequests.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ============================================================= */}
        {/* TAB 1: PRODUCTS MANAGEMENT                                    */}
        {/* ============================================================= */}
        {activeTab === "products" && (
          <div className="space-y-4">
            {/* Header with Search and Add Product Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8e8e93]" />
                <input
                  type="text"
                  placeholder="Search products by title, SKU, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 rounded-xl bg-[#0f0f0f] border border-[#262626] pl-9 pr-4 text-xs text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                />
              </div>

              <button
                onClick={handleAddProduct}
                className="h-10 px-4 rounded-xl bg-[#e5a93c] hover:bg-[#f5c767] text-[#111111] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add Product</span>
              </button>
            </div>

            {/* Products Table */}
            <div className="w-full bg-[#0d0d0d] border border-[#222222] rounded-[18px] overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121212] border-b border-[#222222] text-[#8e8e93] uppercase tracking-wider text-[10.5px]">
                    <tr>
                      <th className="py-3 px-4">Item</th>
                      <th className="py-3 px-3">SKU</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Channel</th>
                      <th className="py-3 px-3">Pricing (Retail / B2B)</th>
                      <th className="py-3 px-3">Stock</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a1a1a]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#121212] transition-colors">
                        {/* Item Name + Thumbnail */}
                        <td className="py-3 px-4 flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg overflow-hidden relative bg-[#1c1c1c] border border-[#262626] shrink-0">
                            <Image
                              src={p.image}
                              alt={p.name}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                            {p.video && (
                              <div
                                title="Has 1:1 Video"
                                className="absolute bottom-0 right-0 bg-[#e5a93c] text-black p-0.5 rounded-tl-[4px] shadow-sm flex items-center justify-center"
                              >
                                <Video className="w-2.5 h-2.5" />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-white font-medium text-[13px]">{p.name}</p>
                              {p.video && (
                                <span className="px-1.5 py-0.5 rounded bg-[#e5a93c]/15 text-[#e5a93c] border border-[#e5a93c]/30 text-[9px] font-semibold">
                                  Video
                                </span>
                              )}
                            </div>
                            <p className="text-[#8e8e93] text-[11px]">{p.subtitle}</p>
                          </div>
                        </td>

                        {/* SKU */}
                        <td className="py-3 px-3 text-[#a0a0a0] font-mono">{p.sku}</td>

                        {/* Category */}
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-0.5 rounded-full border border-[#2f2716] bg-[#141008] text-[#e5a93c] text-[11px]">
                            {p.category}
                          </span>
                        </td>

                        {/* Channel Visibility Badge */}
                        <td className="py-3 px-3">
                          {p.channel === "retail" ? (
                            <span className="px-2 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-950/40 text-emerald-300 text-[10.5px] font-medium whitespace-nowrap">
                              Retail Only
                            </span>
                          ) : p.channel === "wholesale" ? (
                            <span className="px-2 py-0.5 rounded-full border border-sky-500/40 bg-sky-950/40 text-sky-300 text-[10.5px] font-medium whitespace-nowrap">
                              Wholesale Only
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full border border-[#d69e3d]/40 bg-[#241a0c] text-[#f5c767] text-[10.5px] font-medium whitespace-nowrap">
                              Both Channels
                            </span>
                          )}
                        </td>

                        {/* Pricing (Retail & Wholesale) */}
                        <td className="py-3 px-3">
                          <div className="flex flex-col gap-0.5 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 text-[11.5px]">
                              <span className="text-[#777]">Retail:</span>
                              <span className="text-white font-medium">₹{p.retailPrice ?? p.price}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11.5px]">
                              <span className="text-[#777]">B2B:</span>
                              <span className="text-[#f5c767] font-semibold">₹{p.wholesalePrice ?? p.price}</span>
                            </div>
                          </div>
                        </td>

                        {/* Stock & B2B MOQ */}
                        <td className="py-3 px-3">
                          <div className="flex flex-col gap-1 items-start">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                p.stock > 0
                                  ? "bg-emerald-950/60 text-emerald-400 border border-emerald-900/50"
                                  : "bg-rose-950/60 text-rose-400 border border-rose-900/50"
                              }`}
                            >
                              {p.stock} in stock
                            </span>
                            {(p.wholesaleMinQty ?? 1) > 1 && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-950/70 border border-amber-800/60 text-[#f5c767] text-[10px] font-semibold whitespace-nowrap">
                                B2B MOQ: {p.wholesaleMinQty} pcs
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditProduct(p)}
                              className="p-1.5 rounded-lg border border-[#333] hover:border-[#e5a93c] text-[#a0a0a0] hover:text-[#e5a93c] transition-colors cursor-pointer"
                              title="Edit product"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="p-1.5 rounded-lg border border-[#333] hover:border-rose-500 text-[#a0a0a0] hover:text-rose-400 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 2: CATEGORIES MANAGEMENT                                  */}
        {/* ============================================================= */}
        {activeTab === "categories" && (
          <div className="space-y-5 max-w-xl animate-fade-in">
            {/* Add Category Card */}
            <div className="bg-[#0d0d0d] border border-[#222222] rounded-[20px] p-5 shadow-sm space-y-4">
              <div>
                <h3 className="text-white text-[15px] font-serif font-medium">
                  Add New Category
                </h3>
                <p className="text-[#8e8e93] text-xs pt-0.5">
                  Create a new jewellery category and upload its thumbnail for the round mobile boxes.
                </p>
              </div>

              <form onSubmit={handleAddCategory} className="space-y-3.5">
                {/* Name Input */}
                <div>
                  <label className="block text-xs font-medium text-[#a0a0a0] mb-1">
                    Category Name <span className="text-[#e5a93c]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Enter category name (e.g. Chains, Rings, Bangles)"
                    className="w-full h-11 rounded-xl bg-[#141414] border border-[#262626] px-4 text-sm text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                  />
                </div>

                {/* Thumbnail Upload for Round Mobile Box */}
                <div>
                  <label className="block text-xs font-medium text-[#a0a0a0] mb-1">
                    Category Thumbnail <span className="text-[#888] font-normal">(Displayed in the round category boxes)</span>
                  </label>

                  <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[#141414] border border-[#262626]">
                    {/* Circle Preview */}
                    <div className="relative w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-[#d69e3d] via-[#f5c767] to-[#8a6828] shrink-0 shadow-md">
                      <div className="w-full h-full rounded-full bg-[#121212] overflow-hidden flex items-center justify-center">
                        {newCategoryImage ? (
                          <img
                            src={newCategoryImage}
                            alt="Category preview"
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          <div className="text-[#e5a93c] text-center flex flex-col items-center">
                            <Upload className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <input
                        ref={categoryFileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadCategoryThumbnail(file);
                        }}
                      />

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => categoryFileInputRef.current?.click()}
                          disabled={isUploadingCategoryImage}
                          className="px-3 py-1.5 rounded-lg bg-[#222] hover:bg-[#2e2e2e] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border border-[#333] disabled:opacity-50"
                        >
                          {isUploadingCategoryImage ? (
                            <div className="w-3.5 h-3.5 border-2 border-[#e5a93c] border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5 text-[#e5a93c]" />
                          )}
                          <span>{newCategoryImage ? "Change Thumbnail" : "Upload Thumbnail"}</span>
                        </button>

                        {newCategoryImage && (
                          <button
                            type="button"
                            onClick={() => setNewCategoryImage("")}
                            className="p-1.5 rounded-lg text-[#8e8e93] hover:text-rose-400 hover:bg-[#222] transition-colors cursor-pointer"
                            title="Remove thumbnail"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[#777] pt-1">
                        PNG, JPG or WebP (Renders inside round circular shape)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="h-11 px-6 rounded-xl bg-[#e5a93c] hover:bg-[#f5c767] text-black text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Category</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Categories List */}
            <div className="bg-[#0d0d0d] border border-[#222222] rounded-[20px] p-3 divide-y divide-[#1a1a1a]">
              <div className="p-3 flex items-center justify-between text-xs text-[#8e8e93]">
                <span>Category</span>
                <span>Actions</span>
              </div>
              {categories.length > 0 ? (
                categories.map((c) => {
                  const count = products.filter(
                    (p) => p.category?.toLowerCase() === c.name?.toLowerCase()
                  ).length;
                  const isUpdatingThis = updatingCatId === c.id;

                  return (
                    <div
                      key={c.id}
                      className="p-3.5 flex items-center justify-between hover:bg-[#121212] rounded-xl transition-colors gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Round Avatar Thumbnail */}
                        <div className="relative w-11 h-11 rounded-full p-[1.5px] bg-gradient-to-tr from-[#d69e3d] via-[#f5c767] to-[#8a6828] shrink-0 shadow-sm">
                          <div className="w-full h-full rounded-full bg-[#121212] overflow-hidden flex items-center justify-center">
                            {c.image ? (
                              <img
                                src={c.image}
                                alt={c.name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full rounded-full bg-[#171207] flex items-center justify-center text-[#e5a93c]">
                                <Layers className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <p className="text-white font-medium text-[14px] flex items-center gap-2">
                            <span className="truncate">{c.name}</span>
                            {c.image && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-400 font-normal shrink-0">
                                Thumbnail active
                              </span>
                            )}
                          </p>
                          <p className="text-[#8e8e93] text-[11.5px]">{count} products</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Upload / Change thumbnail button for existing category */}
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={isUpdatingThis}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadCategoryThumbnail(file, c.id);
                            }}
                          />
                          <span
                            className="px-2.5 py-1.5 rounded-lg border border-[#333] hover:border-[#e5a93c] text-[11px] text-[#ccc] hover:text-[#e5a93c] flex items-center gap-1 transition-colors"
                            title="Upload or change thumbnail for this category"
                          >
                            {isUpdatingThis ? (
                              <div className="w-3 h-3 border-2 border-[#e5a93c] border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5 text-[#e5a93c]" />
                            )}
                            <span className="hidden sm:inline">
                              {c.image ? "Change Thumbnail" : "Upload Thumbnail"}
                            </span>
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(c.id, c.name)}
                          className="p-2 rounded-lg border border-[#333] hover:border-rose-500 text-[#8e8e93] hover:text-rose-400 transition-colors cursor-pointer"
                          title="Delete category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-[#8e8e93] text-xs">
                  No categories created yet. Enter a name above to create your first category.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 3: ORDERS MANAGEMENT                                      */}
        {/* ============================================================= */}
        {activeTab === "orders" && (() => {
          const wholesaleOrders = orders.filter((o) => o.orderType === "wholesale");
          const retailOrders = orders.filter((o) => o.orderType !== "wholesale");
          const channelOrders = adminOrdersTab === "wholesale" ? wholesaleOrders : retailOrders;
          const displayedOrders = channelOrders.filter((o) =>
            matchesOrderFilter(o, orderSearchQuery, orderDateFilter)
          );
          const hasActiveOrderFilters = Boolean(orderSearchQuery.trim() || orderDateFilter);

          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-white text-[16px] font-serif font-medium">
                    Customer Orders ({orders.length})
                  </h3>
                  <p className="text-[#8e8e93] text-xs">
                    Manage and fulfill your wholesale and retail customer orders
                  </p>
                </div>

                {/* Wholesale vs Retail Tabs */}
                <div className="flex items-center gap-1.5 p-1 bg-[#141414] border border-[#262626] rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setAdminOrdersTab("wholesale")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                      adminOrdersTab === "wholesale"
                        ? "bg-[#e5a93c] text-black shadow-md font-bold"
                        : "text-[#8e8e93] hover:text-white"
                    }`}
                  >
                    <span>Wholesale Orders</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        adminOrdersTab === "wholesale"
                          ? "bg-black/25 text-black font-bold"
                          : "bg-[#222] text-[#e5a93c]"
                      }`}
                    >
                      {wholesaleOrders.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdminOrdersTab("retail")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                      adminOrdersTab === "retail"
                        ? "bg-[#e5a93c] text-black shadow-md font-bold"
                        : "text-[#8e8e93] hover:text-white"
                    }`}
                  >
                    <span>Retail Orders</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        adminOrdersTab === "retail"
                          ? "bg-black/25 text-black font-bold"
                          : "bg-[#222] text-[#e5a93c]"
                      }`}
                    >
                      {retailOrders.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Search Bar: Customer Name, Order ID & Date */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8e8e93]" />
                  <input
                    type="text"
                    placeholder="Search orders by name, order ID (e.g. FC-1001), or date..."
                    value={orderSearchQuery}
                    onChange={(e) => setOrderSearchQuery(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#0f0f0f] border border-[#262626] pl-9 pr-8 text-xs text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                  />
                  {orderSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setOrderSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8e8e93] hover:text-white p-0.5 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial">
                    <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#e5a93c] pointer-events-none" />
                    <input
                      type="date"
                      value={orderDateFilter}
                      onChange={(e) => setOrderDateFilter(e.target.value)}
                      aria-label="Filter orders by date"
                      title="Filter by order date"
                      className="h-10 w-full sm:w-auto rounded-xl bg-[#0f0f0f] border border-[#262626] pl-8 pr-3 text-xs text-white outline-none focus:border-[#e5a93c] [color-scheme:dark]"
                    />
                  </div>
                  {hasActiveOrderFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSearchQuery("");
                        setOrderDateFilter("");
                      }}
                      className="h-10 px-3 rounded-xl bg-[#141414] border border-[#2a2a2a] hover:border-[#e5a93c]/60 text-xs text-[#e5a93c] font-medium transition-colors cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {displayedOrders.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayedOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-[#0d0d0d] border border-[#222222] rounded-[20px] p-5 shadow-md flex flex-col justify-between space-y-4"
                    >
                      {/* Header: Order # + Date + Channel Badge */}
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[#e5a93c] font-mono font-semibold text-sm">
                              {ord.orderNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                ord.orderType === "wholesale"
                                  ? "bg-amber-950/60 text-[#f5c767] border border-[#e5a93c]/50"
                                  : "bg-blue-950/60 text-blue-300 border border-blue-800/50"
                              }`}
                            >
                              {ord.orderType === "wholesale" ? "Wholesale" : "Retail"}
                            </span>
                          </div>
                          <p className="text-[#8e8e93] text-xs pt-1">
                            {new Date(ord.createdAt).toLocaleString()}
                          </p>
                        </div>

                        {/* Status Badge & Actions */}
                        <div className="flex items-center gap-2">
                          <select
                            value={!ord.status || (ord.status as string) === "Pending" ? "Confirmed" : ord.status}
                            onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                            className={`text-xs font-semibold rounded-lg px-2.5 py-1 border outline-none cursor-pointer ${
                              ord.status === "Delivered"
                                ? "bg-emerald-950/60 text-emerald-400 border-emerald-800"
                                : ord.status === "Dispatched"
                                ? "bg-blue-950/60 text-blue-400 border-blue-800"
                                : ord.status === "Packing"
                                ? "bg-purple-950/60 text-purple-300 border-purple-700"
                                : "bg-amber-950/60 text-[#f5c767] border-[#e5a93c]"
                            }`}
                          >
                            <option value="Confirmed">Confirmed</option>
                            <option value="Packing">Packing</option>
                            <option value="Dispatched">Dispatched</option>
                            <option value="Delivered">Delivered</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(ord.id, ord.orderNumber)}
                            className="p-1.5 rounded-lg bg-red-950/40 border border-red-800/60 text-red-400 hover:bg-red-900/60 hover:text-red-200 transition-colors cursor-pointer"
                            title="Delete Order"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Customer & Payment Info */}
                      <div className="p-3.5 rounded-xl bg-[#141414] border border-[#222222] space-y-2 text-xs">
                        <div className="flex items-center justify-between pb-1.5 border-b border-[#1f1f1f]">
                          <span className="text-[#e5a93c] font-semibold flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                            <User className="w-3.5 h-3.5" />
                            <span>Customer Details</span>
                          </span>
                          {ord.paymentStatus === "paid" || ord.razorpayPaymentId ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-950/70 border border-emerald-700/60 text-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                              <span>Paid via Razorpay</span>
                              {ord.razorpayPaymentId && (
                                <span className="font-mono text-[9px] text-emerald-400/80">({ord.razorpayPaymentId})</span>
                              )}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-950/60 border border-amber-800/50 text-[#f5c767]">
                              Pending Payment
                            </span>
                          )}
                        </div>

                        {/* Customer Name */}
                        <div className="flex items-center justify-between">
                          <span className="text-[#8e8e93]">Name:</span>
                          <span className="text-white font-medium">
                            {ord.customerName ||
                              (typeof ord.shippingAddress === "object" ? ord.shippingAddress?.contactName : "") ||
                              "Customer"}
                          </span>
                        </div>

                        {/* Customer Phone */}
                        <div className="flex items-center justify-between">
                          <span className="text-[#8e8e93]">Phone:</span>
                          <span className="text-white font-medium">
                            {(() => {
                              const rawPhone =
                                (typeof ord.shippingAddress === "object" && ord.shippingAddress?.phone) ||
                                ord.customerMobile ||
                                "";
                              if (!rawPhone) return "Not provided";
                              return rawPhone.startsWith("+") || rawPhone.includes("@")
                                ? rawPhone
                                : `+91 ${rawPhone}`;
                            })()}
                          </span>
                        </div>

                        {/* Customer Email */}
                        {ord.customerEmail && (
                          <div className="flex items-center justify-between">
                            <span className="text-[#8e8e93]">Email:</span>
                            <span className="text-white font-medium truncate max-w-[220px]" title={ord.customerEmail}>{ord.customerEmail}</span>
                          </div>
                        )}

                        {/* Actual Delivery Address & Pincode */}
                        {(() => {
                          const addr: any =
                            ord.shippingAddress ||
                            retailUsers.find((u) => u.mobile === ord.customerMobile || u.email === ord.customerEmail)?.addresses?.[0];

                          return addr ? (
                            <div className="pt-2 mt-1 border-t border-[#1f1f1f] space-y-1">
                              <span className="text-[#e5a93c] font-semibold flex items-center gap-1 text-[11px] uppercase tracking-wider">
                                <MapPin className="w-3.5 h-3.5" />
                                <span>Delivery Address &amp; Pincode</span>
                              </span>
                              {typeof addr === "string" ? (
                                <p className="text-[#ddd] text-xs leading-relaxed pl-1">{addr}</p>
                              ) : (
                                <div className="text-[#ddd] text-xs leading-relaxed pl-1 space-y-1 bg-[#0a0a0a] p-2.5 rounded-lg border border-[#1f1f1f]">
                                  {addr.contactName && addr.contactName !== ord.customerName && (
                                    <p><span className="text-[#888]">Recipient:</span> {addr.contactName}</p>
                                  )}
                                  {addr.businessName && (
                                    <p><span className="text-[#888]">Business:</span> {addr.businessName}</p>
                                  )}
                                  <p className="text-white font-medium">{addr.addressLine}</p>
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[#ccc]">
                                    <span>{[addr.city, addr.state].filter(Boolean).join(", ")}</span>
                                    {addr.pincode && (
                                      <span className="px-2 py-0.5 rounded bg-[#1c160c] border border-[#e5a93c]/40 text-[#f5c767] font-mono text-[11px] font-semibold">
                                        PIN: {addr.pincode}
                                      </span>
                                    )}
                                  </div>
                                  {addr.phone && addr.phone !== ord.customerMobile && (
                                    <p className="text-[#888] text-[11px]">Delivery Phone: +91 {addr.phone}</p>
                                  )}
                                  {addr.gstin && (
                                    <p className="text-[#888] text-[11px]">GSTIN: {addr.gstin}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="pt-1.5 mt-1 border-t border-[#1f1f1f]">
                              <span className="text-[#777] text-[11px] italic">No address provided at checkout</span>
                            </div>
                          );
                        })()}

                        {/* Customer Quick Note */}
                        <div className="pt-2 mt-1 border-t border-[#1f1f1f] space-y-1">
                          <span className="text-[#e5a93c] font-semibold flex items-center gap-1 text-[11px] uppercase tracking-wider">
                            <FileText className="w-3.5 h-3.5" />
                            <span>Quick Note</span>
                          </span>
                          {ord.quickNote ? (
                            <p className="text-amber-100 text-xs leading-relaxed bg-[#1a1409] border border-[#e5a93c]/30 p-2.5 rounded-lg whitespace-pre-wrap">
                              {ord.quickNote}
                            </p>
                          ) : (
                            <p className="text-[#777] text-[11px] italic pl-1">No quick note added</p>
                          )}
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="space-y-2">
                        {ord.items.map((item, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-xs py-1 border-b border-[#1c1c1c] last:border-0"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded relative bg-[#1c1c1c] overflow-hidden shrink-0">
                                <Image
                                  src={item.image || `${R2_BASE}/products/moon-necklace.jpg`}
                                  alt={item.name}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              </div>
                              <div>
                                <p className="text-white font-medium">{item.name}</p>
                                <p className="text-[#8e8e93] text-[10.5px]">Qty: {item.quantity}</p>
                              </div>
                            </div>
                            <span className="text-[#f5c767] font-medium">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Pricing Breakdown */}
                      <div className="pt-2 border-t border-[#1f1f1f] flex items-center justify-between text-xs">
                        <span className="text-[#8e8e93]">
                          Subtotal: ₹{ord.subtotal} | GST (3%): ₹{ord.gst ?? 0} | Shipping: {ord.shipping > 0 ? `₹${ord.shipping}` : "Free"}
                        </span>
                        <span className="text-white text-sm font-semibold">Total: ₹{ord.total}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full bg-[#0d0d0d] border border-[#222222] rounded-[20px] p-12 text-center space-y-2">
                  <p className="text-white font-medium text-sm">
                    {hasActiveOrderFilters
                      ? `No matching ${adminOrdersTab === "wholesale" ? "wholesale" : "retail"} orders found`
                      : `No ${adminOrdersTab === "wholesale" ? "wholesale" : "retail"} orders found`}
                  </p>
                  <p className="text-[#8e8e93] text-xs">
                    {hasActiveOrderFilters
                      ? "Try adjusting the search text or date filter."
                      : `Orders placed on the ${adminOrdersTab === "wholesale" ? "wholesale" : "retail"} store will appear here.`}
                  </p>
                  {hasActiveOrderFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSearchQuery("");
                        setOrderDateFilter("");
                      }}
                      className="mt-2 px-4 py-1.5 rounded-full bg-[#1c160c] border border-[#e5a93c]/60 text-[#e5a93c] text-xs font-semibold hover:bg-[#e5a93c] hover:text-black transition-all cursor-pointer"
                    >
                      Reset Search &amp; Date
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* ============================================================= */}
        {/* TAB 4: OVERVIEW                                               */}
        {/* ============================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* Stat 1 */}
              <div className="p-4 rounded-[18px] bg-[#0d0d0d] border border-[#222] space-y-1">
                <p className="text-[#8e8e93] text-xs">Total Products</p>
                <p className="text-[#e5a93c] text-2xl font-serif font-bold">{products.length}</p>
              </div>

              {/* Stat 2 */}
              <div className="p-4 rounded-[18px] bg-[#0d0d0d] border border-[#222] space-y-1">
                <p className="text-[#8e8e93] text-xs">Categories</p>
                <p className="text-[#e5a93c] text-2xl font-serif font-bold">{categories.length}</p>
              </div>

              {/* Stat 3 */}
              <div className="p-4 rounded-[18px] bg-[#0d0d0d] border border-[#222] space-y-1">
                <p className="text-[#8e8e93] text-xs">Total Orders</p>
                <p className="text-[#e5a93c] text-2xl font-serif font-bold">{orders.length}</p>
              </div>

              {/* Stat 4 */}
              <div className="p-4 rounded-[18px] bg-[#0d0d0d] border border-[#222] space-y-1">
                <p className="text-[#8e8e93] text-xs">Gross Revenue</p>
                <p className="text-[#f5c767] text-2xl font-serif font-bold">₹{totalRevenue.toLocaleString()}</p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#0d0d0d] border border-[#222] space-y-3">
              <h4 className="text-white text-sm font-semibold">Quick Guide</h4>
              <p className="text-xs text-[#a0a0a0] leading-relaxed">
                • <strong>Products</strong>: Add new jewellery items or edit prices and stock. Uploaded photos are pushed directly to your Cloudflare R2 bucket.<br />
                • <strong>Categories</strong>: Create new sections (e.g. Rings, Bracelets) that immediately appear in the store's category pop-up.<br />
                • <strong>Orders</strong>: View incoming buyer orders with phone numbers and mark them as Confirmed, Packing, Dispatched, or Delivered.<br />
                • <strong>Store Settings</strong>: Change Hero Banner image &amp; title, edit the About Us story and modal, and update Navbar announcement offer tags.<br />
                • <strong>Account Requests</strong>: Review wholesale buyer applications with shop name, contact email, and Instagram profile. Approve to grant instant wholesale pricing access.
              </p>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 5: USERS & ACCOUNTS (WHOLESALE PARTNERS & RETAIL USERS)   */}
        {/* ============================================================= */}
        {activeTab === "requests" && (
          <div className="space-y-4 animate-fade-in">
            {/* Top Switcher: Wholesale Partners vs Retail Customers */}
            <div className="flex bg-[#111] p-1.5 rounded-2xl border border-[#262626] max-w-lg mb-2">
              <button
                type="button"
                onClick={() => setUsersSubTab("wholesale")}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  usersSubTab === "wholesale"
                    ? "bg-[#e5a93c] text-black shadow-md"
                    : "text-[#8e8e93] hover:text-white"
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Wholesale Partners</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${usersSubTab === "wholesale" ? "bg-black/25 text-black" : "bg-[#222] text-[#aaa]"}`}>
                  {accountRequests.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setUsersSubTab("retail")}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  usersSubTab === "retail"
                    ? "bg-[#e5a93c] text-black shadow-md"
                    : "text-[#8e8e93] hover:text-white"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Retail Customers</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${usersSubTab === "retail" ? "bg-black/25 text-black" : "bg-[#222] text-[#aaa]"}`}>
                  {retailUsers.length}
                </span>
              </button>
            </div>

            {usersSubTab === "retail" ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0d0d0d] border border-[#222] p-4 rounded-[20px]">
                  <div>
                    <h4 className="text-white font-serif font-bold text-sm">Retail Customers Table</h4>
                    <p className="text-[11px] text-[#8e8e93]">
                      Direct 2-step OTP customers. Zero admin approval needed for purchasing.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#777]" />
                    <input
                      type="text"
                      placeholder="Search retail email or name..."
                      value={requestSearch}
                      onChange={(e) => setRequestSearch(e.target.value)}
                      className="w-full h-9 rounded-xl bg-[#141414] border border-[#262626] pl-8 pr-3 text-xs text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                    />
                  </div>
                </div>

                {(() => {
                  const filteredRetail = retailUsers.filter((u) => {
                    if (!requestSearch) return true;
                    const q = requestSearch.toLowerCase();
                    return (
                      u.name.toLowerCase().includes(q) ||
                      u.email.toLowerCase().includes(q) ||
                      (u.mobile && u.mobile.includes(q))
                    );
                  });

                  if (filteredRetail.length === 0) {
                    return (
                      <div className="p-12 text-center bg-[#0d0d0d] border border-[#222] rounded-[24px] space-y-2">
                        <Users className="w-10 h-10 mx-auto text-[#555]" />
                        <h4 className="text-white text-base font-serif font-medium">No Retail Customers Found</h4>
                        <p className="text-xs text-[#777]">Retail customers who verify OTP will appear here.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {filteredRetail.map((u) => (
                        <div
                          key={u.id}
                          className="p-4 rounded-[20px] bg-[#0d0d0d] border border-[#222] hover:border-[#333] transition-all space-y-2.5 shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <h4 className="text-white font-semibold text-sm">{u.name}</h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              Active • Instant Access
                            </span>
                          </div>
                          <div className="space-y-1 text-xs text-[#8e8e93]">
                            <p className="flex items-center gap-1.5 text-white/90">
                              <Mail className="w-3.5 h-3.5 text-[#e5a93c]" />
                              <span>{u.email}</span>
                            </p>
                            {u.mobile && u.mobile !== u.email && (
                              <p className="flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-[#e5a93c]" />
                                <span>+91 {u.mobile}</span>
                              </p>
                            )}
                            <div className="pt-2 border-t border-[#1c1c1c] flex items-center justify-between">
                              <p className="text-[11px] text-[#666]">
                                Registered: {new Date(u.createdAt).toLocaleDateString()}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleDeleteRetailUser(u.id, u.name)}
                                className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 transition-all border border-rose-500/20 cursor-pointer"
                                title="Delete customer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <>
            {/* Header & Filter Controls for Wholesale */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0d0d0d] border border-[#222] p-4 rounded-[20px]">
              <div className="flex items-center gap-2 overflow-x-auto">
                {(["all", "pending", "approved", "rejected"] as const).map((filter) => {
                  const count =
                    filter === "all"
                      ? accountRequests.length
                      : accountRequests.filter((r) => r.status === filter).length;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setRequestFilter(filter)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                        requestFilter === filter
                          ? "bg-[#e5a93c] text-black font-semibold shadow-md"
                          : "bg-[#141414] border border-[#262626] text-[#8e8e93] hover:text-white"
                      }`}
                    >
                      <span>{filter === "all" ? "All Requests" : filter}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          requestFilter === filter
                            ? "bg-black/20 text-black"
                            : filter === "pending" && count > 0
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-[#222] text-[#777]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search in Requests */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#777]" />
                <input
                  type="text"
                  placeholder="Search name, shop, or phone..."
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[#141414] border border-[#262626] pl-8 pr-3 text-xs text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                />
              </div>
            </div>

            {/* Filtered Account Requests Cards / Table */}
            {(() => {
              const filtered = accountRequests.filter((req) => {
                if (requestFilter !== "all" && req.status !== requestFilter) return false;
                if (!requestSearch) return true;
                const q = requestSearch.toLowerCase();
                return (
                  req.name.toLowerCase().includes(q) ||
                  req.businessName.toLowerCase().includes(q) ||
                  req.mobile.includes(q) ||
                  req.email.toLowerCase().includes(q) ||
                  (req.instagramId && req.instagramId.toLowerCase().includes(q))
                );
              });

              if (filtered.length === 0) {
                return (
                  <div className="p-12 text-center bg-[#0d0d0d] border border-[#222] rounded-[24px] space-y-2">
                    <Users className="w-10 h-10 mx-auto text-[#555]" />
                    <h4 className="text-white text-base font-serif font-medium">No Account Requests</h4>
                    <p className="text-xs text-[#777]">
                      {requestFilter === "all"
                        ? "No wholesale applications have been received yet."
                        : `No ${requestFilter} wholesale applications found.`}
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filtered.map((req) => (
                    <div
                      key={req.id}
                      className="p-5 rounded-[22px] bg-[#0d0d0d] border border-[#222] hover:border-[#333] transition-all space-y-4 shadow-md"
                    >
                      {/* Top Header: Business Name & Status */}
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#1c1c1c]">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-white font-semibold text-[15px]">
                              {req.businessName}
                            </h4>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold capitalize ${
                                req.status === "approved"
                                  ? "bg-emerald-950/80 border border-emerald-500/50 text-emerald-300"
                                  : req.status === "rejected"
                                  ? "bg-red-950/80 border border-red-500/50 text-red-300"
                                  : "bg-amber-950/80 border border-amber-500/50 text-amber-300 animate-pulse"
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>
                          <p className="text-[#8e8e93] text-xs mt-0.5 flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#e5a93c]" />
                            <span>{req.name}</span>
                            <span className="text-[#555]">•</span>
                            <span>
                              {new Date(req.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteRequest(req.id)}
                          title="Delete Request"
                          className="p-1.5 rounded-lg text-[#666] hover:text-red-400 hover:bg-red-950/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Contact Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-[#141414] border border-[#1f1f1f] flex items-center justify-between">
                          <div className="flex items-center gap-2 text-[#a0a0a0]">
                            <Phone className="w-3.5 h-3.5 text-[#e5a93c]" />
                            <span>+91 {req.mobile}</span>
                          </div>
                          <a
                            href={`https://wa.me/91${req.mobile}?text=Hello%20${encodeURIComponent(
                              req.name
                            )}%2C%20this%20is%20Fab%20Creations%20regarding%20your%20wholesale%20account.`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:underline flex items-center gap-0.5 font-medium"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Chat</span>
                          </a>
                        </div>

                        <div className="p-2.5 rounded-xl bg-[#141414] border border-[#1f1f1f] flex items-center gap-2 text-[#a0a0a0] truncate">
                          <Mail className="w-3.5 h-3.5 text-[#e5a93c] shrink-0" />
                          <a
                            href={`mailto:${req.email}`}
                            className="hover:text-white truncate"
                            title={req.email}
                          >
                            {req.email}
                          </a>
                        </div>

                        {req.instagramId && (
                          <div className="p-2.5 rounded-xl bg-[#141414] border border-[#1f1f1f] flex items-center gap-2 text-[#a0a0a0] sm:col-span-2">
                            <Instagram className="w-3.5 h-3.5 text-[#e5a93c] shrink-0" />
                            <a
                              href={`https://instagram.com/${req.instagramId.replace("@", "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#e5a93c] hover:underline font-medium"
                            >
                              {req.instagramId.startsWith("@") ? req.instagramId : `@${req.instagramId}`}
                            </a>
                            <span className="text-[#666] text-[11px]">(Instagram Shop)</span>
                          </div>
                        )}
                      </div>

                      {req.rejectionReason && (
                        <div className="p-2 rounded-lg bg-red-950/30 border border-red-900/40 text-[11px] text-red-300">
                          Rejection Reason: {req.rejectionReason}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="pt-2 flex items-center gap-2 border-t border-[#1c1c1c]">
                        {req.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => handleApproveRequest(req.id)}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Approve Wholesale Account</span>
                          </button>
                        )}

                        {req.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => handleRejectRequest(req.id)}
                            className="py-2 px-3 rounded-xl bg-[#181818] hover:bg-red-950/50 border border-[#2a2a2a] hover:border-red-600/50 text-[#8e8e93] hover:text-red-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
            </>
          )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 4: SETTINGS (HERO BANNER, ABOUT US, OFFER TAGS)           */}
        {/* ============================================================= */}
        {activeTab === "settings" && (
          <div className="space-y-6 max-w-4xl pb-12">
            {/* Header with Save Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1f1f1f]">
              <div>
                <h3 className="text-white text-lg font-serif font-medium">Store Settings</h3>
                <p className="text-xs text-[#8e8e93]">
                  Change offer text above the navbar, hero banner image &amp; text, and About Us content.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAboutUsPreviewOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#141414] hover:bg-[#1f1f1f] border border-[#2a2a2a] text-xs font-medium text-[#ccc] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview About Us</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveSettings()}
                  disabled={isSavingSettings}
                  className="px-4 py-2 rounded-xl bg-[#e5a93c] hover:bg-[#f5c767] text-[#111] text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md disabled:opacity-50"
                >
                  {isSavingSettings ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Hidden Hero Image Upload Input */}
            <input
              ref={heroFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleHeroImageUpload}
            />

            {/* 1. Navbar Offer Ticker */}
            <div className="p-5 rounded-2xl bg-[#0d0d0d] border border-[#222222] space-y-4">
              <div className="flex items-center gap-2.5">
                <Megaphone className="w-4 h-4 text-[#e5a93c]" />
                <h4 className="text-white text-sm font-semibold">Offer Text Above Navbar</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Retail Offer Text</label>
                  <input
                    type="text"
                    value={settings.navbarRetailOffer}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, navbarRetailOffer: e.target.value }))
                    }
                    placeholder="e.g. New customers enjoy 15% off on first order • Code: FAB15"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Wholesale Offer Text</label>
                  <input
                    type="text"
                    value={settings.navbarWholesaleOffer}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, navbarWholesaleOffer: e.target.value }))
                    }
                    placeholder="e.g. B2B Wholesale Portal Active • Minimum Order: ₹3,000 across cart"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Checkout & Shipping Rules (B2B & B2C) */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#0d0d0d] border border-[#222222] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1f1f1f]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#1c160c] border border-[#e5a93c]/30 text-[#e5a93c]">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-white text-sm font-semibold">Checkout Minimums &amp; Delivery Rules</h4>
                    <p className="text-xs text-[#8e8e93]">
                      Configure minimum cart value, minimum quantity, free delivery logic &amp; shipping charges separately for B2B and B2C channels.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-[#e5a93c] px-2.5 py-0.5 rounded-full bg-[#1c160c] border border-[#e5a93c]/30 self-start sm:self-auto font-medium">
                  Live Rules
                </span>
              </div>

              {/* 2-Column Grid: B2B Wholesale Rules & B2C Retail Rules */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Column 1: B2B Wholesale Channel Configuration */}
                <div className="p-4 rounded-xl bg-[#12100a] border border-[#3d2f16] space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#e5a93c] text-xs font-semibold">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>B2B Wholesale Channel Rules</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-[#e5a93c]/15 text-[#e5a93c] border border-[#e5a93c]/30 font-medium">
                      Wholesale Mode
                    </span>
                  </div>

                  {/* Wholesale Minimum Cart Value */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#ccc] font-medium flex items-center justify-between">
                      <span>Minimum Cart Value (₹) *</span>
                      <span className="text-[11px] text-[#e5a93c] font-semibold">₹{(settings.wholesaleMinCartValue ?? 3000).toLocaleString("en-IN")}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={settings.wholesaleMinCartValue ?? 3000}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          wholesaleMinCartValue: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full h-10 rounded-xl bg-[#181818] border border-[#2e2e2e] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                      placeholder="e.g. 3000"
                    />
                    <p className="text-[10.5px] text-[#777]">
                      Minimum subtotal across cart required to place a B2B wholesale order.
                    </p>
                  </div>

                  {/* Wholesale Minimum Total Quantity */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#ccc] font-medium flex items-center justify-between">
                      <span>Minimum Order Quantity (Pieces across cart) *</span>
                      <span className="text-[11px] text-[#e5a93c] font-semibold">{settings.wholesaleMinQuantity ?? 1} pcs</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={settings.wholesaleMinQuantity ?? 1}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          wholesaleMinQuantity: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        }))
                      }
                      className="w-full h-10 rounded-xl bg-[#181818] border border-[#2e2e2e] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                      placeholder="e.g. 1"
                    />
                    <p className="text-[10.5px] text-[#777]">
                      Total items quantity required in wholesale cart (set 1 for no quantity threshold).
                    </p>
                  </div>

                  {/* Wholesale Delivery Charges */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#ccc] font-medium flex items-center justify-between">
                      <span>Delivery Charge (₹) *</span>
                      <span className="text-[11px] text-[#e5a93c] font-semibold">
                        {(settings.wholesaleDeliveryCharge ?? 125) === 0 ? "FREE" : `₹${settings.wholesaleDeliveryCharge ?? 125}`}
                      </span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={settings.wholesaleDeliveryCharge ?? 125}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          wholesaleDeliveryCharge: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full h-10 rounded-xl bg-[#181818] border border-[#2e2e2e] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                      placeholder="e.g. 125 (0 for Free)"
                    />
                    <p className="text-[10.5px] text-[#777]">
                      Fixed courier / dispatch charge applied to wholesale orders (enter 0 for free delivery).
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#0e0c07] border border-[#2d220f] text-[11px] text-[#a89b80] leading-relaxed">
                    💡 <strong>Active Rule:</strong> B2B checkout allows orders ≥ <strong>₹{(settings.wholesaleMinCartValue ?? 3000).toLocaleString("en-IN")}</strong> and ≥ <strong>{settings.wholesaleMinQuantity ?? 1} pcs</strong> with <strong>₹{settings.wholesaleDeliveryCharge ?? 125}</strong> delivery fee.
                  </div>
                </div>

                {/* Column 2: B2C Retail Channel Configuration */}
                <div className="p-4 rounded-xl bg-[#0c1310] border border-[#1b3d2b] space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>B2C Retail Channel Rules</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 font-medium">
                      Retail Mode
                    </span>
                  </div>

                  {/* Retail Minimum Cart Value */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#ccc] font-medium flex items-center justify-between">
                      <span>Minimum Cart Value (₹)</span>
                      <span className="text-[11px] text-emerald-400 font-semibold">
                        {(settings.retailMinCartValue ?? 0) === 0 ? "No Minimum (₹0)" : `₹${(settings.retailMinCartValue ?? 0).toLocaleString("en-IN")}`}
                      </span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={settings.retailMinCartValue ?? 0}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          retailMinCartValue: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full h-10 rounded-xl bg-[#181818] border border-[#2e2e2e] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-emerald-500"
                      placeholder="e.g. 0 (leave 0 for no minimum)"
                    />
                    <p className="text-[10.5px] text-[#777]">
                      Minimum cart subtotal to place a retail order (leave 0 for no minimum).
                    </p>
                  </div>

                  {/* Retail Free Shipping Threshold */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#ccc] font-medium flex items-center justify-between">
                      <span>Free Shipping Above (₹) *</span>
                      <span className="text-[11px] text-emerald-400 font-semibold">₹{(settings.retailFreeShippingThreshold ?? 999).toLocaleString("en-IN")}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={settings.retailFreeShippingThreshold ?? 999}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          retailFreeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full h-10 rounded-xl bg-[#181818] border border-[#2e2e2e] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-emerald-500"
                      placeholder="e.g. 999"
                    />
                    <p className="text-[10.5px] text-[#777]">
                      Retail orders with subtotal above this threshold automatically receive 100% FREE shipping!
                    </p>
                  </div>

                  {/* Retail Delivery Charges */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#ccc] font-medium flex items-center justify-between">
                      <span>Standard Delivery Charge (₹) *</span>
                      <span className="text-[11px] text-emerald-400 font-semibold">₹{settings.retailDeliveryCharge ?? 125}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={settings.retailDeliveryCharge ?? 125}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          retailDeliveryCharge: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full h-10 rounded-xl bg-[#181818] border border-[#2e2e2e] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-emerald-500"
                      placeholder="e.g. 125"
                    />
                    <p className="text-[10.5px] text-[#777]">
                      Charged when order subtotal is below the free shipping threshold (₹{(settings.retailFreeShippingThreshold ?? 999).toLocaleString("en-IN")}).
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#07140e] border border-[#143322] text-[11px] text-[#86a894] leading-relaxed">
                    💡 <strong>Active Rule:</strong> B2C gets <strong>FREE delivery</strong> on orders ≥ <strong>₹{(settings.retailFreeShippingThreshold ?? 999).toLocaleString("en-IN")}</strong>; orders below pay <strong>₹{settings.retailDeliveryCharge ?? 125}</strong> delivery charge.
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Hero Banner */}
            <div className="p-5 rounded-2xl bg-[#0d0d0d] border border-[#222222] space-y-4">
              <div className="flex items-center gap-2.5">
                <ImageIcon className="w-4 h-4 text-[#e5a93c]" />
                <h4 className="text-white text-sm font-semibold">Hero Banner</h4>
              </div>

              {/* Banner Image Preview & Upload */}
              <div className="flex flex-col sm:flex-row items-center gap-4 p-3.5 rounded-xl bg-[#141414] border border-[#242424]">
                <div className="relative w-full sm:w-44 h-24 rounded-lg overflow-hidden border border-[#333] bg-[#0a0a0a] shrink-0">
                  {settings.heroBannerImage ? (
                    <Image
                      src={settings.heroBannerImage}
                      alt="Banner"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] text-[#666]">
                      No image
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => heroFileInputRef.current?.click()}
                      disabled={isUploadingHero}
                      className="px-3.5 py-2 rounded-xl bg-[#222] hover:bg-[#2c2c2c] border border-[#3a3a3a] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isUploadingHero ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#e5a93c]" />
                          <span>Uploading image...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 text-[#e5a93c]" />
                          <span>Upload New Banner Image</span>
                        </>
                      )}
                    </button>
                    <span className="text-[11px] text-[#777]">PNG, JPG, or WebP</span>
                  </div>
                  <p className="text-[11px] text-[#777]">
                    Click to choose a banner image from your device. Recommended: 1920 × 800px.
                  </p>
                </div>
              </div>

              {/* Banner Text Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Banner Title</label>
                  <input
                    type="text"
                    value={settings.heroTitle}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, heroTitle: e.target.value }))
                    }
                    placeholder="Designed for Every You"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Subtitle / Badge</label>
                  <input
                    type="text"
                    value={settings.heroSubtitle}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                    }
                    placeholder="TIMELESS JEWELRY"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Tagline</label>
                  <input
                    type="text"
                    value={settings.heroTagline}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, heroTagline: e.target.value }))
                    }
                    placeholder="ANTI TARNISH | PREMIUM QUALITY"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Button Text</label>
                  <input
                    type="text"
                    value={settings.heroButtonText}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, heroButtonText: e.target.value }))
                    }
                    placeholder="SHOP NOW"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>
              </div>
            </div>

            {/* 3. About Us Story */}
            <div className="p-5 rounded-2xl bg-[#0d0d0d] border border-[#222222] space-y-4">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-[#e5a93c]" />
                <h4 className="text-white text-sm font-semibold">About Us Content</h4>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Headline</label>
                  <input
                    type="text"
                    value={settings.aboutHeadline}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, aboutHeadline: e.target.value }))
                    }
                    placeholder="Jewellery that completes the look."
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Story Introduction (Paragraph 1)</label>
                  <textarea
                    rows={2}
                    value={settings.aboutParagraph1}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, aboutParagraph1: e.target.value }))
                    }
                    className="w-full rounded-xl bg-[#141414] border border-[#262626] p-3 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c] resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Brand Background (Paragraph 2)</label>
                  <textarea
                    rows={2}
                    value={settings.aboutParagraph2}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, aboutParagraph2: e.target.value }))
                    }
                    className="w-full rounded-xl bg-[#141414] border border-[#262626] p-3 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c] resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#aaa]">Collection Details (Paragraph 3)</label>
                  <textarea
                    rows={2}
                    value={settings.aboutParagraph3}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, aboutParagraph3: e.target.value }))
                    }
                    className="w-full rounded-xl bg-[#141414] border border-[#262626] p-3 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#aaa]">B2B Highlight Title</label>
                    <input
                      type="text"
                      value={settings.aboutHighlightTitle}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, aboutHighlightTitle: e.target.value }))
                      }
                      className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-[#aaa]">Footer Tagline</label>
                    <input
                      type="text"
                      value={settings.aboutFooterHighlight}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, aboutFooterHighlight: e.target.value }))
                      }
                      className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Product Attribute Lists (Metal Types & Use Cases) */}
            <div className="p-5 rounded-2xl bg-[#0d0d0d] border border-[#222222] space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#1c160c] border border-[#e5a93c]/30 text-[#e5a93c]">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-white text-sm font-semibold">Product Attribute Lists</h4>
                    <p className="text-xs text-[#8e8e93]">
                      Manage option lists for Metal Type and Use Case that appear when adding/editing products.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-[#e5a93c] px-2.5 py-0.5 rounded-full bg-[#1c160c] border border-[#e5a93c]/30 hidden sm:inline font-medium">
                  Catalog Options
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Metal Types Manager */}
                <div className="p-4 rounded-xl bg-[#121212] border border-[#222222] space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-white text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#e5a93c]" />
                      <span>Metal Types ({(settings.metalTypes || defaultSettings.metalTypes || []).length})</span>
                    </h5>
                    <span className="text-[10px] text-[#777]">Appears in Add Product</span>
                  </div>

                  {/* Add Input */}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Add new metal type..."
                      value={settingsNewMetal}
                      onChange={(e) => setSettingsNewMetal(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSettingsAddMetal();
                        }
                      }}
                      className="flex-1 h-9 rounded-xl bg-[#181818] border border-[#2a2a2a] px-3 text-xs text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                    />
                    <button
                      type="button"
                      onClick={handleSettingsAddMetal}
                      className="h-9 px-3 rounded-xl bg-[#e5a93c] hover:bg-[#d4982f] text-black font-semibold text-xs flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 mr-0.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {/* Tags list */}
                  <div className="flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto pr-1 pt-1">
                    {(settings.metalTypes || defaultSettings.metalTypes || []).map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a1a1a] border border-[#2c2c2c] text-xs text-white group"
                      >
                        <span>{m}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveMetalType(m)}
                          className="text-[#666] hover:text-rose-400 transition-colors ml-0.5"
                          title={`Remove ${m}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Use Cases Manager */}
                <div className="p-4 rounded-xl bg-[#121212] border border-[#222222] space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-white text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#e5a93c]" />
                      <span>Use Cases ({(settings.useCases || defaultSettings.useCases || []).length})</span>
                    </h5>
                    <span className="text-[10px] text-[#777]">Appears in Add Product</span>
                  </div>

                  {/* Add Input */}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Add new use case..."
                      value={settingsNewUseCase}
                      onChange={(e) => setSettingsNewUseCase(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSettingsAddUseCase();
                        }
                      }}
                      className="flex-1 h-9 rounded-xl bg-[#181818] border border-[#2a2a2a] px-3 text-xs text-white placeholder-[#666] outline-none focus:border-[#e5a93c]"
                    />
                    <button
                      type="button"
                      onClick={handleSettingsAddUseCase}
                      className="h-9 px-3 rounded-xl bg-[#e5a93c] hover:bg-[#d4982f] text-black font-semibold text-xs flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 mr-0.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {/* Tags list */}
                  <div className="flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto pr-1 pt-1">
                    {(settings.useCases || defaultSettings.useCases || []).map((u) => (
                      <span
                        key={u}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a1a1a] border border-[#2c2c2c] text-xs text-white group"
                      >
                        <span>{u}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveUseCase(u)}
                          className="text-[#666] hover:text-rose-400 transition-colors ml-0.5"
                          title={`Remove ${u}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Admin Panel Password & Security */}
            <div className="p-5 rounded-2xl bg-[#0d0d0d] border border-[#222222] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#1c160c] border border-[#e5a93c]/30 text-[#e5a93c]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-white text-sm font-semibold">Admin Panel Password & Security</h4>
                    <p className="text-xs text-[#8e8e93]">
                      Change the master password used to log into this admin panel.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-[#e5a93c] px-2.5 py-0.5 rounded-full bg-[#1c160c] border border-[#e5a93c]/30 hidden sm:inline font-medium">
                  Security Settings
                </span>
              </div>

              <form onSubmit={handleChangeAdminPassword} className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Current Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#aaa]">Current Password *</label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        required
                        value={passwordChange.currentPassword}
                        onChange={(e) =>
                          setPasswordChange((prev) => ({ ...prev, currentPassword: e.target.value }))
                        }
                        placeholder="Current password"
                        className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 pr-9 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666] hover:text-white"
                      >
                        {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#aaa]">New Password (min 6 chars) *</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        value={passwordChange.newPassword}
                        onChange={(e) =>
                          setPasswordChange((prev) => ({ ...prev, newPassword: e.target.value }))
                        }
                        placeholder="New strong password"
                        className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 pr-9 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666] hover:text-white"
                      >
                        {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#aaa]">Confirm New Password *</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={passwordChange.confirmPassword}
                        onChange={(e) =>
                          setPasswordChange((prev) => ({ ...prev, confirmPassword: e.target.value }))
                        }
                        placeholder="Re-type new password"
                        className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3.5 pr-9 text-xs text-white placeholder-[#555] outline-none focus:border-[#e5a93c]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666] hover:text-white"
                      >
                        {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-[#777]">
                    Once updated, you will use this new password on your next admin login.
                  </p>
                  <button
                    type="submit"
                    disabled={isChangingPassword}
                    className="px-4 py-2 rounded-xl bg-[#1c160c] border border-[#e5a93c] text-[#e5a93c] hover:bg-[#e5a93c] hover:text-black text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                  >
                    {isChangingPassword ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Update Admin Password</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Bottom Save Button */}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => handleSaveSettings()}
                disabled={isSavingSettings}
                className="px-6 py-2.5 rounded-xl bg-[#e5a93c] hover:bg-[#f5c767] text-[#111] text-xs font-semibold flex items-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md disabled:opacity-50"
              >
                {isSavingSettings ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================= */}
      {/* ABOUT US MODAL PREVIEW                                         */}
      {/* ============================================================= */}
      <AboutUsModal
        isOpen={isAboutUsPreviewOpen}
        onClose={() => setIsAboutUsPreviewOpen(false)}
        settings={settings}
      />

      {/* ============================================================= */}
      {/* PRODUCT ADD / EDIT MODAL                                      */}
      {/* ============================================================= */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg bg-[#0d0d0d] border border-[#d69e3d] rounded-[24px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#222]">
              <h3 className="text-white text-[18px] font-serif font-medium">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-[#8e8e93] hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProduct} className="space-y-4 pt-4 text-xs">
              {/* Product Photos (Up to 4) with 4-Slot Grid & Batch Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[#a0a0a0] font-medium flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#e5a93c]" />
                    <span>Product Photos (Up to 4 Photos · Cover & Gallery)</span>
                  </label>
                  <span className="text-[10.5px] text-[#888] font-mono">
                    {((productForm.images && productForm.images.length > 0)
                      ? productForm.images
                      : productForm.image
                      ? [productForm.image]
                      : []
                    ).length} / 4 photos
                  </span>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  multiple
                  className="hidden"
                />

                {/* 4-Slot Photo Thumbnail Grid */}
                {(() => {
                  const currentPhotos = (productForm.images && productForm.images.length > 0)
                    ? productForm.images
                    : productForm.image
                    ? [productForm.image]
                    : [];

                  return (
                    <div className="grid grid-cols-4 gap-2.5">
                      {[0, 1, 2, 3].map((slotIdx) => {
                        const photoUrl = currentPhotos[slotIdx];
                        if (photoUrl) {
                          const isCover = slotIdx === 0;
                          return (
                            <div
                              key={slotIdx}
                              className={`relative aspect-square rounded-xl bg-[#141414] border overflow-hidden group shadow-md ${
                                isCover ? "border-[#e5a93c] ring-1 ring-[#e5a93c]/50" : "border-[#2a2a2a]"
                              }`}
                            >
                              <Image
                                src={photoUrl}
                                alt={`Product Photo ${slotIdx + 1}`}
                                fill
                                unoptimized
                                className="object-cover"
                              />

                              {/* Cover Badge or Set As Cover button */}
                              {isCover ? (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-[#e5a93c] text-black font-bold text-[9px] uppercase tracking-wider shadow">
                                  Cover
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSetCoverPhoto(slotIdx);
                                  }}
                                  className="absolute bottom-1 left-1 right-1 py-0.5 rounded bg-black/80 hover:bg-[#e5a93c] text-[#e5a93c] hover:text-black text-[9px] font-semibold transition-colors opacity-90 group-hover:opacity-100 text-center backdrop-blur-sm cursor-pointer"
                                  title="Set as primary cover photo"
                                >
                                  Make Cover
                                </button>
                              )}

                              {/* Remove Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemovePhoto(slotIdx);
                                }}
                                className="absolute top-1 right-1 w-5 h-5 rounded-md bg-black/80 hover:bg-red-950 text-red-400 hover:text-red-300 border border-red-800/50 flex items-center justify-center transition-colors cursor-pointer shadow"
                                title="Remove this photo"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        }

                        // Empty slot
                        const isNextAvailable = slotIdx === currentPhotos.length;
                        return (
                          <div
                            key={slotIdx}
                            onClick={() => {
                              if (isNextAvailable && !isUploadingImage) {
                                fileInputRef.current?.click();
                              }
                            }}
                            className={`aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 transition-all select-none ${
                              isNextAvailable
                                ? "border-[#3a3a3a] hover:border-[#e5a93c] bg-[#121212] hover:bg-[#1c160c] cursor-pointer group text-[#777] hover:text-[#e5a93c]"
                                : "border-[#202020] bg-[#0d0d0d] text-[#333] cursor-not-allowed"
                            }`}
                          >
                            {isNextAvailable ? (
                              <>
                                <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                <span className="text-[10px] font-medium">Add #{slotIdx + 1}</span>
                              </>
                            ) : (
                              <span className="text-[10px] font-mono">Slot {slotIdx + 1}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Drag & Drop Upload Zone */}
                <div
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => {
                    const currentPhotos = (productForm.images && productForm.images.length > 0)
                      ? productForm.images
                      : productForm.image
                      ? [productForm.image]
                      : [];
                    if (currentPhotos.length < 4 && !isUploadingImage) {
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`relative w-full rounded-2xl p-3.5 border-2 border-dashed transition-all duration-200 flex flex-col sm:flex-row items-center justify-between gap-3 select-none ${
                    isDraggingImage
                      ? "border-[#e5a93c] bg-[#1c160c] shadow-[0_0_20px_rgba(229,169,60,0.35)] scale-[1.01]"
                      : "border-[#2c2c2c] bg-[#111111] hover:border-[#e5a93c]/50 hover:bg-[#15120c]"
                  } ${
                    ((productForm.images?.length || (productForm.image ? 1 : 0)) >= 4)
                      ? "opacity-60 cursor-default"
                      : "cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#161616] border border-[#262626] flex items-center justify-center shrink-0">
                      {isUploadingImage ? (
                        <div className="w-5 h-5 border-2 border-[#e5a93c]/30 border-t-[#e5a93c] rounded-full animate-spin" />
                      ) : (
                        <Upload className={`w-5 h-5 ${isDraggingImage ? "text-[#e5a93c] animate-bounce" : "text-[#777]"}`} />
                      )}
                    </div>
                    <div className="text-left space-y-0.5">
                      {isUploadingImage ? (
                        <>
                          <p className="text-[#e5a93c] font-semibold text-xs animate-pulse">
                            Uploading & converting to WebP on Cloudflare R2...
                          </p>
                          <p className="text-[#777] text-[11px]">Processing batch uploads</p>
                        </>
                      ) : isDraggingImage ? (
                        <>
                          <p className="text-[#e5a93c] font-semibold text-xs">
                            Drop up to 4 photos here!
                          </p>
                          <p className="text-[#aaa] text-[11px]">Release to start upload immediately</p>
                        </>
                      ) : ((productForm.images?.length || (productForm.image ? 1 : 0)) >= 4) ? (
                        <>
                          <p className="text-emerald-400 font-medium text-xs">
                            ✓ Maximum 4 photos uploaded
                          </p>
                          <p className="text-[#777] text-[11px]">
                            Delete any photo above to upload new ones.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-white font-medium text-xs">
                            <span className="text-[#e5a93c] font-semibold">Drag & drop</span> up to 4 photos, or <span className="text-[#e5a93c] underline">browse files</span>
                          </p>
                          <p className="text-[#777] text-[11px]">
                            Upload up to 4 photos · Auto-compressed to WebP on R2
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isUploadingImage || ((productForm.images?.length || (productForm.image ? 1 : 0)) >= 4)}
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#1c160c] border border-[#e5a93c] text-[#e5a93c] hover:bg-[#e5a93c] hover:text-black font-semibold text-xs transition-all cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                  >
                    {isUploadingImage
                      ? "Uploading..."
                      : ((productForm.images?.length || (productForm.image ? 1 : 0)) >= 4)
                      ? "Max Reached"
                      : "Browse Photos"}
                  </button>
                </div>
              </div>

              {/* 1:1 Product Video (Optional, max 5s loop) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[#a0a0a0] font-medium flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-[#e5a93c]" />
                    <span>1:1 Product Video (Optional · Max 5s Loop)</span>
                  </label>
                  <span className="text-[10px] text-[#888]">Plays when customer slides to video</span>
                </div>

                <input
                  type="file"
                  ref={videoFileInputRef}
                  onChange={handleVideoUpload}
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="hidden"
                />

                <div
                  onDragEnter={handleVideoDragEnter}
                  onDragOver={handleVideoDragOver}
                  onDragLeave={handleVideoDragLeave}
                  onDrop={handleVideoDrop}
                  onClick={() => videoFileInputRef.current?.click()}
                  className={`relative w-full rounded-2xl p-4 border-2 border-dashed transition-all duration-200 cursor-pointer flex flex-col sm:flex-row items-center gap-4 select-none ${
                    isDraggingVideo
                      ? "border-[#e5a93c] bg-[#1c160c] shadow-[0_0_20px_rgba(229,169,60,0.35)] scale-[1.01]"
                      : productForm.video
                      ? "border-[#333] bg-[#0f0f0f] hover:border-[#e5a93c]/50 hover:bg-[#15120c]"
                      : "border-[#2c2c2c] bg-[#111111] hover:border-[#e5a93c]/50 hover:bg-[#15120c]"
                  }`}
                >
                  {/* Video Preview / Upload Icon Thumbnail */}
                  <div className="w-20 h-20 rounded-xl bg-[#161616] border border-[#262626] overflow-hidden relative flex items-center justify-center shrink-0 shadow-inner">
                    {productForm.video ? (
                      <video
                        src={productForm.video}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Film className={`w-7 h-7 transition-colors ${isDraggingVideo ? "text-[#e5a93c] animate-bounce" : "text-[#555]"}`} />
                    )}
                    {isUploadingVideo && (
                      <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-[#e5a93c]/30 border-t-[#e5a93c] rounded-full animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Drop zone helper text and status */}
                  <div className="flex-1 text-center sm:text-left space-y-1">
                    {isUploadingVideo ? (
                      <div>
                        <p className="text-[#e5a93c] font-semibold text-xs animate-pulse">
                          Uploading 1:1 video to Cloudflare R2...
                        </p>
                        <p className="text-[#777] text-[11px]">Validating 5s duration & hosting on CDN</p>
                      </div>
                    ) : isDraggingVideo ? (
                      <div>
                        <p className="text-[#e5a93c] font-semibold text-xs">
                          Drop square video here!
                        </p>
                        <p className="text-[#aaa] text-[11px]">Release to upload 5s loop</p>
                      </div>
                    ) : productForm.video ? (
                      <div>
                        <div className="flex items-center gap-2 justify-center sm:justify-start">
                          <span className="text-emerald-400 font-semibold text-xs flex items-center gap-1">
                            ✓ 1:1 Video Ready (5s loop)
                          </span>
                          <span className="text-[10px] text-[#777]">· Drag new video to replace</span>
                        </div>
                        <p className="text-[#888] text-[11px] truncate max-w-[260px]">
                          {productForm.video}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-white font-medium text-xs">
                          <span className="text-[#e5a93c] font-semibold">Drag & drop</span> 5s video, or <span className="text-[#e5a93c] underline">browse files</span>
                        </p>
                        <p className="text-[#777] text-[11px]">
                          Square 1:1 MP4 / WebM · Max 5 seconds · &lt; 15MB
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    {productForm.video && !isUploadingVideo && (
                      <button
                        type="button"
                        onClick={handleRemoveVideo}
                        className="px-2.5 py-2 rounded-xl bg-red-950/40 border border-red-800/60 text-red-400 hover:bg-red-900/60 text-xs font-semibold transition-all cursor-pointer shadow-sm"
                        title="Remove video"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isUploadingVideo}
                      onClick={(e) => {
                        e.stopPropagation();
                        videoFileInputRef.current?.click();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#1c160c] border border-[#e5a93c] text-[#e5a93c] hover:bg-[#e5a93c] hover:text-black font-semibold text-xs transition-all cursor-pointer shrink-0 disabled:opacity-50 shadow-sm"
                    >
                      {isUploadingVideo ? "Uploading..." : productForm.video ? "Change Video" : "Select Video"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Title & SKU */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="e.g. Moon Necklace"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                </div>

                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium">SKU</label>
                  <input
                    type="text"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    placeholder="e.g. 979"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                </div>
              </div>

              {/* Channel Availability (Both / Wholesale / Retail) */}
              <div className="space-y-1.5">
                <label className="block text-[#a0a0a0] font-medium text-xs">
                  Store Channel Availability *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "both", label: "Both Channels", sub: "Retail & Wholesale" },
                    { id: "wholesale", label: "Wholesale Only", sub: "B2B with login" },
                    { id: "retail", label: "Retail Only", sub: "Public (no login)" },
                  ].map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setProductForm({ ...productForm, channel: ch.id as any })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        productForm.channel === ch.id
                          ? "border-[#e5a93c] bg-[#221808] text-white shadow-sm ring-1 ring-[#e5a93c]"
                          : "border-[#242424] bg-[#121212] text-[#8e8e93] hover:border-[#383838]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-semibold text-[11.5px] text-white">{ch.label}</span>
                        {productForm.channel === ch.id && (
                          <span className="w-2 h-2 rounded-full bg-[#e5a93c]" />
                        )}
                      </div>
                      <span className="text-[10px] text-[#777]">{ch.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dual Price Boxes: Retail Price & Wholesale Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium">
                    Retail Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={productForm.retailPrice}
                    onChange={(e) => setProductForm({ ...productForm, retailPrice: e.target.value })}
                    placeholder="e.g. 299"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                  <p className="text-[10.5px] text-[#666] mt-0.5">Public price (No login)</p>
                </div>

                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium">
                    Wholesale Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={productForm.wholesalePrice}
                    onChange={(e) => setProductForm({ ...productForm, wholesalePrice: e.target.value })}
                    placeholder="e.g. 80"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                  <p className="text-[10.5px] text-[#666] mt-0.5">B2B price (OTP login)</p>
                </div>
              </div>

              {/* Category (Strict dropdown of existing categories only) */}
              <div>
                <label className="block text-[#a0a0a0] mb-1 font-medium">Category *</label>
                {categories.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-900/50 text-amber-300 text-xs">
                    No categories found. Please add categories first in the <strong>Categories</strong> tab.
                  </div>
                ) : (
                  <select
                    required
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c] cursor-pointer"
                  >
                    <option value="" disabled>-- Select an Existing Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-[10.5px] text-[#666] mt-1">
                  Products can only be assigned to existing categories. To create a new category, use the dedicated Categories tab.
                </p>
              </div>

              {/* Stock, B2B MOQ, and Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium">Stock Units *</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                  <p className="text-[10px] text-[#666] mt-0.5">Available stock</p>
                </div>

                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium flex items-center justify-between">
                    <span>B2B Min. Qty</span>
                    <span className="text-[10px] text-[#e5a93c] font-semibold">MOQ</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={productForm.wholesaleMinQty}
                    onChange={(e) => setProductForm({ ...productForm, wholesaleMinQty: e.target.value })}
                    placeholder="1"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                  <p className="text-[10px] text-[#666] mt-0.5">Min. pcs for wholesale</p>
                </div>

                <div>
                  <label className="block text-[#a0a0a0] mb-1 font-medium">Subtitle / Tagline</label>
                  <input
                    type="text"
                    value={productForm.subtitle}
                    onChange={(e) => setProductForm({ ...productForm, subtitle: e.target.value })}
                    placeholder="e.g. Long Lasting"
                    className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white outline-none focus:border-[#e5a93c]"
                  />
                  <p className="text-[10px] text-[#666] mt-0.5">Short tagline</p>
                </div>
              </div>

              {/* Metal Type & Use Case (Occasion) List Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Metal Type List */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="text-[#a0a0a0] font-medium text-xs flex items-center gap-1">
                      <span>Metal Type</span>
                      <span className="text-[#e5a93c]">*</span>
                    </label>
                    {!isAddingMetal ? (
                      <button
                        type="button"
                        onClick={() => setIsAddingMetal(true)}
                        className="text-[11px] text-[#e5a93c] hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Option</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingMetal(false);
                          setNewMetalInput("");
                        }}
                        className="text-[11px] text-[#8e8e93] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {!isAddingMetal ? (
                    <select
                      value={productForm.metal}
                      onChange={(e) => {
                        if (e.target.value === "__add_new__") {
                          setIsAddingMetal(true);
                        } else {
                          setProductForm({ ...productForm, metal: e.target.value });
                        }
                      }}
                      className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white text-xs outline-none focus:border-[#e5a93c] cursor-pointer"
                    >
                      {availableMetalTypes.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                      <option value="__add_new__" className="text-[#e5a93c] font-semibold bg-[#1a150c]">
                        + Add New Metal Type to List...
                      </option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={newMetalInput}
                        onChange={(e) => setNewMetalInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddNewMetal();
                          } else if (e.key === "Escape") {
                            setIsAddingMetal(false);
                            setNewMetalInput("");
                          }
                        }}
                        placeholder="e.g. 925 Sterling Silver"
                        className="flex-1 h-10 rounded-xl bg-[#141414] border border-[#e5a93c] px-3 text-white text-xs outline-none placeholder:text-[#666]"
                      />
                      <button
                        type="button"
                        onClick={handleAddNewMetal}
                        className="h-10 px-3 rounded-xl bg-[#e5a93c] hover:bg-[#d4982f] text-black font-semibold text-xs flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  )}
                  <p className="text-[10px] text-[#666]">
                    Select from list or click &quot;+ Add Option&quot; to add new
                  </p>
                </div>

                {/* Use Case (Occasion) List */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="text-[#a0a0a0] font-medium text-xs flex items-center gap-1">
                      <span>Use Case</span>
                      <span className="text-[#e5a93c]">*</span>
                    </label>
                    {!isAddingUseCase ? (
                      <button
                        type="button"
                        onClick={() => setIsAddingUseCase(true)}
                        className="text-[11px] text-[#e5a93c] hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Option</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingUseCase(false);
                          setNewUseCaseInput("");
                        }}
                        className="text-[11px] text-[#8e8e93] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {!isAddingUseCase ? (
                    <select
                      value={productForm.occasion}
                      onChange={(e) => {
                        if (e.target.value === "__add_new__") {
                          setIsAddingUseCase(true);
                        } else {
                          setProductForm({ ...productForm, occasion: e.target.value });
                        }
                      }}
                      className="w-full h-10 rounded-xl bg-[#141414] border border-[#262626] px-3 text-white text-xs outline-none focus:border-[#e5a93c] cursor-pointer"
                    >
                      {availableUseCases.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                      <option value="__add_new__" className="text-[#e5a93c] font-semibold bg-[#1a150c]">
                        + Add New Use Case to List...
                      </option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={newUseCaseInput}
                        onChange={(e) => setNewUseCaseInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddNewUseCase();
                          } else if (e.key === "Escape") {
                            setIsAddingUseCase(false);
                            setNewUseCaseInput("");
                          }
                        }}
                        placeholder="e.g. Vacation Wear / Festive"
                        className="flex-1 h-10 rounded-xl bg-[#141414] border border-[#e5a93c] px-3 text-white text-xs outline-none placeholder:text-[#666]"
                      />
                      <button
                        type="button"
                        onClick={handleAddNewUseCase}
                        className="h-10 px-3 rounded-xl bg-[#e5a93c] hover:bg-[#d4982f] text-black font-semibold text-xs flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  )}
                  <p className="text-[10px] text-[#666]">
                    Select from list or click &quot;+ Add Option&quot; to add new
                  </p>
                </div>
              </div>

              {/* Product Description */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#a0a0a0] font-medium flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#e5a93c]" />
                    <span>Product Description</span>
                  </label>
                  <span className="text-[10px] text-[#777]">Displayed on customer Product Details page</span>
                </div>
                <textarea
                  rows={4}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Enter detailed product description (e.g., handcrafted with anti-tarnish waterproof stainless steel, 18K gold polish, styling notes, dimensions, care instructions)..."
                  className="w-full rounded-xl bg-[#141414] border border-[#262626] p-3 text-white text-xs outline-none focus:border-[#e5a93c] placeholder:text-[#555] resize-y leading-relaxed"
                />
                <p className="text-[10.5px] text-[#666] mt-1">
                  This description is prominently shown on the product page in the dedicated Description card.
                </p>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#e5a93c] to-[#f5c767] text-black font-semibold text-xs flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer shadow-lg"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{editingProduct ? "Update Product" : "Save Product to Store"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
