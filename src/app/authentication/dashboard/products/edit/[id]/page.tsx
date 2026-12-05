'use client';

import AdminCheck from '@/app/Auth/Admin/AdminCheck';
import Loading from '@/Components/Common/Loading';
import type { InventoryStatus, SkinType } from '@/models/productsSchema';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { ChangeEvent, FormEvent, ReactElement } from 'react';
import { Suspense, useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiImage,
  FiLayers,
  FiPackage,
  FiPlus,
  FiTag,
  FiTrash2,
  FiTruck,
  FiUpload,
  FiVideo,
} from 'react-icons/fi';

// ============================================================================
// Types & Constants
// ============================================================================

type TabId = 'vital' | 'description' | 'offer' | 'cosmetics' | 'media';

interface SpecificationRow {
  key: string;
  value: string;
}

interface VariantFormRow {
  sku: string;
  shade: string;
  volume: string;
  finish: string;
  price: string;
  stock: string;
  imageUrl: string;
}

interface FetchedProduct {
  _id: string;
  title?: string;
  brand?: string;
  sku?: string;
  asin?: string;
  gtin?: string;
  subCategories?: string[];
  tags?: string[];
  description?: string;
  bulletPoints?: string[];
  specifications?: Array<{ key?: string; value?: string }>;
  price?: {
    basePrice?: number;
    discountPrice?: number;
  };
  stock?: number;
  inventoryStatus?: InventoryStatus;
  mainImage?: string;
  gallery?: string[];
  videoUrl?: string;
  cosmeticsDetails?: {
    skinType?: SkinType[];
    ingredients?: string;
    howToUse?: string;
    countryOfOrigin?: string;
    shelfLifeMonths?: number;
    isAuthentic?: boolean;
  };
  shipping?: {
    weight?: number;
    dimensions?: {
      length?: number;
      width?: number;
      height?: number;
    };
    isPrimeEligible?: boolean;
  };
  variants?: Array<{
    sku?: string;
    attributes?: {
      shade?: string;
      volume?: string;
      finish?: string;
    };
    price?: number;
    stock?: number;
    images?: string[];
  }>;
}

interface CloudinarySignResponse {
  success?: boolean;
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  folder?: string;
  signature?: string;
  error?: string;
}

interface TabConfig {
  id: TabId;
  label: string;
  icon: ReactElement;
}

const TABS: TabConfig[] = [
  { id: 'vital', label: '1. Vital Info', icon: <FiPackage /> },
  { id: 'description', label: '2. Description', icon: <FiLayers /> },
  { id: 'offer', label: '3. Offer & Shipping', icon: <FiTruck /> },
  { id: 'cosmetics', label: '4. Cosmetics & Variants', icon: <FiTag /> },
  { id: 'media', label: '5. Images & Video', icon: <FiImage /> },
];

const COSMETICS_CATEGORIES = [
  'Skincare',
  'Makeup',
  'Haircare',
  'Fragrances',
  'Body Care',
  'Gift Sets',
] as const;

const SKIN_TYPES: SkinType[] = ['All', 'Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'];

const INVENTORY_STATUSES: InventoryStatus[] = ['In Stock', 'Out of Stock', 'Discontinued'];

// ============================================================================
// Inner Edit Component (Wrapped in Suspense for Next.js 16 `useParams()`)
// ============================================================================

function EditProductContent(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const productId = typeof params?.id === 'string' ? params.id : '';

  const [activeTab, setActiveTab] = useState<TabId>('vital');
  const [loadingProduct, setLoadingProduct] = useState<boolean>(true);
  const [notFoundError, setNotFoundError] = useState<string>('');

  // 1. Vital Info
  const [title, setTitle] = useState<string>('');
  const [brand, setBrand] = useState<string>('');
  const [sku, setSku] = useState<string>('');
  const [asin, setAsin] = useState<string>('');
  const [gtin, setGtin] = useState<string>('');
  const [categoryName, setCategoryName] = useState<string>('Skincare');
  const [tagsInput, setTagsInput] = useState<string>('');

  // 2. Description & Specs
  const [description, setDescription] = useState<string>('');
  const [bulletPoints, setBulletPoints] = useState<string[]>(['']);
  const [specifications, setSpecifications] = useState<SpecificationRow[]>([]);

  // 3. Offer & Shipping
  const [basePrice, setBasePrice] = useState<string>('');
  const [discountPrice, setDiscountPrice] = useState<string>('');
  const [stock, setStock] = useState<string>('0');
  const [inventoryStatus, setInventoryStatus] = useState<InventoryStatus>('In Stock');
  const [shippingWeight, setShippingWeight] = useState<string>('');
  const [lengthCm, setLengthCm] = useState<string>('');
  const [widthCm, setWidthCm] = useState<string>('');
  const [heightCm, setHeightCm] = useState<string>('');
  const [isPrimeEligible, setIsPrimeEligible] = useState<boolean>(false);

  // 4. Cosmetics & Variants
  const [selectedSkinTypes, setSelectedSkinTypes] = useState<SkinType[]>(['All']);
  const [countryOfOrigin, setCountryOfOrigin] = useState<string>('');
  const [shelfLifeMonths, setShelfLifeMonths] = useState<string>('');
  const [ingredients, setIngredients] = useState<string>('');
  const [howToUse, setHowToUse] = useState<string>('');
  const [isAuthentic, setIsAuthentic] = useState<boolean>(true);
  const [variants, setVariants] = useState<VariantFormRow[]>([]);

  // 5. Media
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [galleryInput, setGalleryInput] = useState<string>('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>('');
  const [videoUrl, setVideoUrl] = useState<string>('');

  // Submission State
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadStep, setUploadStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  // Load existing product from MongoDB
  useEffect(() => {
    let isMounted = true;

    const loadProduct = async (): Promise<void> => {
      if (!productId) {
        if (isMounted) {
          setNotFoundError('Missing product ID.');
          setLoadingProduct(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/products/edit/${encodeURIComponent(productId)}`, {
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          success?: boolean;
          product?: FetchedProduct;
          error?: string;
        };

        if (!res.ok || !data.success || !data.product) {
          throw new Error(data.error || 'Product not found.');
        }

        if (!isMounted) return;

        const p = data.product;
        setTitle(p.title ?? '');
        setBrand(p.brand ?? '');
        setSku(p.sku ?? '');
        setAsin(p.asin ?? '');
        setGtin(p.gtin ?? '');
        setCategoryName(p.subCategories?.[0] || 'Skincare');
        setTagsInput((p.tags ?? []).join(', '));

        setDescription(p.description ?? '');
        setBulletPoints(p.bulletPoints && p.bulletPoints.length > 0 ? p.bulletPoints : ['']);
        setSpecifications(
          (p.specifications ?? []).map((s) => ({
            key: s.key ?? '',
            value: s.value ?? '',
          })),
        );

        setBasePrice(p.price?.basePrice !== undefined ? String(p.price.basePrice) : '');
        setDiscountPrice(p.price?.discountPrice !== undefined ? String(p.price.discountPrice) : '');
        setStock(p.stock !== undefined ? String(p.stock) : '0');
        setInventoryStatus(p.inventoryStatus ?? 'In Stock');

        setShippingWeight(p.shipping?.weight !== undefined ? String(p.shipping.weight) : '');
        setLengthCm(
          p.shipping?.dimensions?.length !== undefined ? String(p.shipping.dimensions.length) : '',
        );
        setWidthCm(
          p.shipping?.dimensions?.width !== undefined ? String(p.shipping.dimensions.width) : '',
        );
        setHeightCm(
          p.shipping?.dimensions?.height !== undefined ? String(p.shipping.dimensions.height) : '',
        );
        setIsPrimeEligible(Boolean(p.shipping?.isPrimeEligible));

        setSelectedSkinTypes(
          p.cosmeticsDetails?.skinType && p.cosmeticsDetails.skinType.length > 0
            ? p.cosmeticsDetails.skinType
            : ['All'],
        );
        setCountryOfOrigin(p.cosmeticsDetails?.countryOfOrigin ?? '');
        setShelfLifeMonths(
          p.cosmeticsDetails?.shelfLifeMonths !== undefined
            ? String(p.cosmeticsDetails.shelfLifeMonths)
            : '',
        );
        setIngredients(p.cosmeticsDetails?.ingredients ?? '');
        setHowToUse(p.cosmeticsDetails?.howToUse ?? '');
        setIsAuthentic(p.cosmeticsDetails?.isAuthentic ?? true);

        setVariants(
          (p.variants ?? []).map((v) => ({
            sku: v.sku ?? '',
            shade: v.attributes?.shade ?? '',
            volume: v.attributes?.volume ?? '',
            finish: v.attributes?.finish ?? '',
            price: v.price !== undefined ? String(v.price) : '',
            stock: v.stock !== undefined ? String(v.stock) : '0',
            imageUrl: v.images?.[0] ?? '',
          })),
        );

        setImageUrl(p.mainImage ?? '');
        setGalleryInput((p.gallery ?? []).join(', '));
        setVideoUrl(p.videoUrl ?? '');
      } catch (error: unknown) {
        if (isMounted) {
          setNotFoundError(error instanceof Error ? error.message : 'Failed to load product.');
        }
      } finally {
        if (isMounted) {
          setLoadingProduct(false);
        }
      }
    };

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [productId]);

  const activeTabIndex = TABS.findIndex((t) => t.id === activeTab);
  const goToPrevTab = (): void => {
    if (activeTabIndex > 0) setActiveTab(TABS[activeTabIndex - 1].id);
  };
  const goToNextTab = (): void => {
    if (activeTabIndex < TABS.length - 1) setActiveTab(TABS[activeTabIndex + 1].id);
  };

  const handleToggleSkinType = (skin: SkinType): void => {
    setSelectedSkinTypes((prev) =>
      prev.includes(skin) ? prev.filter((item) => item !== skin) : [...prev, skin],
    );
  };

  const handleBulletChange = (index: number, value: string): void => {
    setBulletPoints((prev) => prev.map((item, i) => (i === index ? value : item)));
  };
  const handleAddBullet = (): void => setBulletPoints((prev) => [...prev, '']);
  const handleRemoveBullet = (index: number): void => {
    setBulletPoints((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : ['']));
  };

  const handleSpecChange = (index: number, field: 'key' | 'value', value: string): void => {
    setSpecifications((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };
  const handleAddSpec = (): void => {
    setSpecifications((prev) => [...prev, { key: '', value: '' }]);
  };
  const handleRemoveSpec = (index: number): void => {
    setSpecifications((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddVariant = (): void => {
    setVariants((prev) => [
      ...prev,
      {
        sku: `${sku || 'CP'}-V${prev.length + 1}`,
        shade: '',
        volume: '',
        finish: '',
        price: basePrice || '',
        stock: '10',
        imageUrl: '',
      },
    ]);
  };
  const handleVariantChange = (index: number, field: keyof VariantFormRow, value: string): void => {
    setVariants((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };
  const handleRemoveVariant = (index: number): void => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0] ?? null;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : '');
  };

  const handleVideoChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0] ?? null;
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoFile(file);
    setVideoPreview(file ? URL.createObjectURL(file) : '');
  };

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const signRes = await fetch('/api/products/upload', { cache: 'no-store' });
    const signData = (await signRes.json()) as CloudinarySignResponse;

    if (
      !signRes.ok ||
      !signData.success ||
      !signData.cloudName ||
      !signData.apiKey ||
      !signData.timestamp ||
      !signData.folder ||
      !signData.signature
    ) {
      throw new Error(signData.error || 'Could not initialize Cloudinary upload.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signData.apiKey);
    formData.append('timestamp', String(signData.timestamp));
    formData.append('folder', signData.folder);
    formData.append('signature', signData.signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/auto/upload`,
      {
        method: 'POST',
        body: formData,
      },
    );

    const result = (await uploadRes.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!uploadRes.ok || !result.secure_url) {
      throw new Error(result.error?.message || 'Cloudinary upload failed.');
    }

    return result.secure_url;
  };

  const handleUpdateSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const parsedBasePrice = Number(basePrice);
    const parsedDiscountPrice = discountPrice ? Number(discountPrice) : undefined;
    const parsedStock = Number(stock || 0);

    if (!title.trim() || !brand.trim() || !sku.trim()) {
      setActiveTab('vital');
      setErrorMessage('Title, Brand, and SKU are required.');
      return;
    }

    if (!description.trim()) {
      setActiveTab('description');
      setErrorMessage('Product Description is required.');
      return;
    }

    if (!Number.isFinite(parsedBasePrice) || parsedBasePrice <= 0) {
      setActiveTab('offer');
      setErrorMessage('Please enter a valid Regular Price in BDT.');
      return;
    }

    if (
      parsedDiscountPrice !== undefined &&
      (parsedDiscountPrice < 0 || parsedDiscountPrice >= parsedBasePrice)
    ) {
      setActiveTab('offer');
      setErrorMessage('Offer Price must be lower than Regular Price.');
      return;
    }

    if (!imageFile && !imageUrl.trim()) {
      setActiveTab('media');
      setErrorMessage('Main Product Image is required.');
      return;
    }

    setSubmitting(true);
    try {
      let finalMainImage = imageUrl.trim();
      if (imageFile) {
        setUploadStep('Uploading new image to Cloudinary...');
        finalMainImage = await uploadToCloudinary(imageFile);
      }

      let finalVideoUrl = videoUrl.trim();
      if (videoFile) {
        setUploadStep('Uploading new video to Cloudinary...');
        finalVideoUrl = await uploadToCloudinary(videoFile);
      }

      setUploadStep('Saving changes to MongoDB...');

      const galleryUrls = galleryInput
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean);

      const tags = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const cleanedBullets = bulletPoints.map((b) => b.trim()).filter(Boolean);
      const cleanedSpecs = specifications
        .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
        .filter((s) => s.key && s.value);

      const cleanedVariants = variants
        .filter((v) => v.sku.trim() && Number(v.price) > 0)
        .map((v) => ({
          sku: v.sku.trim().toUpperCase(),
          attributes: {
            ...(v.shade.trim() ? { shade: v.shade.trim() } : {}),
            ...(v.volume.trim() ? { volume: v.volume.trim() } : {}),
            ...(v.finish.trim() ? { finish: v.finish.trim() } : {}),
          },
          price: Number(v.price),
          stock: Math.max(0, Number(v.stock || 0)),
          images: v.imageUrl.trim() ? [v.imageUrl.trim()] : [],
        }));

      const updatePayload = {
        title: title.trim(),
        brand: brand.trim(),
        sku: sku.trim().toUpperCase(),
        asin: asin.trim() ? asin.trim().toUpperCase() : undefined,
        gtin: gtin.trim() || undefined,
        description: description.trim(),
        bulletPoints: cleanedBullets,
        subCategories: [categoryName],
        tags: Array.from(new Set([categoryName.toLowerCase(), ...tags])),
        price: {
          basePrice: parsedBasePrice,
          ...(parsedDiscountPrice && parsedDiscountPrice > 0
            ? { discountPrice: parsedDiscountPrice }
            : {}),
          currency: 'BDT',
        },
        stock: Number.isFinite(parsedStock) ? Math.max(0, parsedStock) : 0,
        inventoryStatus,
        mainImage: finalMainImage,
        gallery: galleryUrls,
        videoUrl: finalVideoUrl,
        specifications: cleanedSpecs,
        cosmeticsDetails: {
          skinType: selectedSkinTypes.length > 0 ? selectedSkinTypes : (['All'] as SkinType[]),
          ingredients: ingredients.trim() || undefined,
          howToUse: howToUse.trim() || undefined,
          countryOfOrigin: countryOfOrigin.trim() || undefined,
          shelfLifeMonths: shelfLifeMonths ? Number(shelfLifeMonths) : undefined,
          isAuthentic,
        },
        shipping: {
          ...(shippingWeight ? { weight: Number(shippingWeight) } : {}),
          dimensions: {
            ...(lengthCm ? { length: Number(lengthCm) } : {}),
            ...(widthCm ? { width: Number(widthCm) } : {}),
            ...(heightCm ? { height: Number(heightCm) } : {}),
            unit: 'cm',
          },
          isPrimeEligible,
        },
        variants: cleanedVariants,
      };

      const res = await fetch(`/api/products/edit/${encodeURIComponent(productId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });

      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update product.');
      }

      setImageUrl(finalMainImage);
      setVideoUrl(finalVideoUrl);
      setImageFile(null);
      setVideoFile(null);
      setSuccessMessage('Product updated successfully!');
      router.refresh();
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setSubmitting(false);
      setUploadStep('');
    }
  };

  if (loadingProduct) {
    return <Loading message='Loading product details...' />;
  }

  if (notFoundError) {
    return (
      <div className='max-w-xl mx-auto rounded-3xl border border-line bg-surface p-8 text-center my-8'>
        <h2 className='font-display text-xl font-bold text-ink'>Could Not Load Product</h2>
        <p className='text-sm text-red-600 mt-2 mb-5'>{notFoundError}</p>
        <Link
          href='/authentication/dashboard/products'
          className='inline-flex items-center gap-2 rounded-full bg-brand text-brand-foreground px-6 py-2.5 text-sm font-semibold'
        >
          <FiArrowLeft /> Back to Products
        </Link>
      </div>
    );
  }

  const activeImgPreview = imagePreview || imageUrl.trim();
  const activeVidPreview = videoPreview || videoUrl.trim();
  const parsedBase = Number(basePrice || 0);
  const parsedOffer = Number(discountPrice || 0);
  const displayPrice = parsedOffer > 0 && parsedOffer < parsedBase ? parsedOffer : parsedBase;
  const discountPct =
    parsedBase > 0 && parsedOffer > 0 && parsedOffer < parsedBase
      ? Math.round(((parsedBase - parsedOffer) / parsedBase) * 100)
      : 0;

  const inputClass =
    'mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition';
  const labelClass = 'block text-xs font-semibold text-ink';

  return (
    <AdminCheck>
      <section className='max-w-7xl mx-auto font-sans pb-12 space-y-6'>
        {/* Top Bar */}
        <div className='rounded-2xl border border-line bg-surface p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div>
            <Link
              href='/authentication/dashboard/products'
              className='inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline mb-1'
            >
              <FiArrowLeft /> Back to Products
            </Link>
            <h1 className='font-display text-2xl font-bold text-ink'>Edit Cosmetic Product</h1>
          </div>

          <span className='rounded-full bg-brand-soft border border-line px-4 py-1.5 text-xs font-semibold text-brand'>
            SKU: {sku}
          </span>
        </div>

        <form
          onSubmit={handleUpdateSubmit}
          className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
        >
          {/* Left 8 Cols: Tabbed Form */}
          <div className='lg:col-span-8 rounded-2xl border border-line bg-surface shadow-xs overflow-hidden'>
            <div className='flex overflow-x-auto border-b border-line bg-surface-muted'>
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type='button'
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3.5 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition cursor-pointer ${
                      isActive
                        ? 'border-brand bg-surface text-brand'
                        : 'border-transparent text-ink-muted hover:text-ink hover:bg-surface/60'
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className='p-6 space-y-6'>
              {/* TAB 1 */}
              {activeTab === 'vital' && (
                <div className='space-y-4'>
                  <div>
                    <label htmlFor='title' className={labelClass}>
                      Product Title *
                    </label>
                    <input
                      id='title'
                      type='text'
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <label htmlFor='brand' className={labelClass}>
                        Brand Name *
                      </label>
                      <input
                        id='brand'
                        type='text'
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='categoryName' className={labelClass}>
                        Category *
                      </label>
                      <select
                        id='categoryName'
                        value={categoryName}
                        onChange={(e) => setCategoryName(e.target.value)}
                        className={inputClass}
                      >
                        {COSMETICS_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
                    <div>
                      <label htmlFor='sku' className={labelClass}>
                        Seller SKU *
                      </label>
                      <input
                        id='sku'
                        type='text'
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='asin' className={labelClass}>
                        ASIN
                      </label>
                      <input
                        id='asin'
                        type='text'
                        value={asin}
                        onChange={(e) => setAsin(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='gtin' className={labelClass}>
                        GTIN
                      </label>
                      <input
                        id='gtin'
                        type='text'
                        value={gtin}
                        onChange={(e) => setGtin(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor='tags' className={labelClass}>
                      Tags (comma separated)
                    </label>
                    <input
                      id='tags'
                      type='text'
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2 */}
              {activeTab === 'description' && (
                <div className='space-y-6'>
                  <div>
                    <label htmlFor='description' className={labelClass}>
                      Description *
                    </label>
                    <textarea
                      id='description'
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <div className='rounded-2xl border border-line bg-card-pink/40 p-4 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-bold text-ink'>Bullet Points</h3>
                      <button
                        type='button'
                        onClick={handleAddBullet}
                        className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold cursor-pointer'
                      >
                        <FiPlus /> Add Bullet
                      </button>
                    </div>
                    {bulletPoints.map((point, index) => (
                      <div key={index} className='flex items-center gap-2'>
                        <input
                          type='text'
                          value={point}
                          onChange={(e) => handleBulletChange(index, e.target.value)}
                          className='w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink'
                        />
                        <button
                          type='button'
                          onClick={() => handleRemoveBullet(index)}
                          className='p-2 text-ink-muted hover:text-red-600 cursor-pointer'
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className='rounded-2xl border border-line bg-card-mint/40 p-4 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-bold text-ink'>Specifications</h3>
                      <button
                        type='button'
                        onClick={handleAddSpec}
                        className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold cursor-pointer'
                      >
                        <FiPlus /> Add Row
                      </button>
                    </div>
                    {specifications.map((spec, index) => (
                      <div key={index} className='flex items-center gap-2'>
                        <input
                          type='text'
                          value={spec.key}
                          onChange={(e) => handleSpecChange(index, 'key', e.target.value)}
                          placeholder='Key'
                          className='w-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink'
                        />
                        <input
                          type='text'
                          value={spec.value}
                          onChange={(e) => handleSpecChange(index, 'value', e.target.value)}
                          placeholder='Value'
                          className='w-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink'
                        />
                        <button
                          type='button'
                          onClick={() => handleRemoveSpec(index)}
                          className='p-2 text-ink-muted hover:text-red-600 cursor-pointer'
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3 */}
              {activeTab === 'offer' && (
                <div className='space-y-6'>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <label htmlFor='basePrice' className={labelClass}>
                        Regular Price (৳ BDT) *
                      </label>
                      <input
                        id='basePrice'
                        type='number'
                        min={1}
                        value={basePrice}
                        onChange={(e) => setBasePrice(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='discountPrice' className={labelClass}>
                        Offer Price (৳ BDT)
                      </label>
                      <input
                        id='discountPrice'
                        type='number'
                        min={0}
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='stock' className={labelClass}>
                        Stock Quantity
                      </label>
                      <input
                        id='stock'
                        type='number'
                        min={0}
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='inventoryStatus' className={labelClass}>
                        Inventory Status
                      </label>
                      <select
                        id='inventoryStatus'
                        value={inventoryStatus}
                        onChange={(e) => setInventoryStatus(e.target.value as InventoryStatus)}
                        className={inputClass}
                      >
                        {INVENTORY_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className='rounded-2xl border border-line bg-surface-muted p-4 space-y-4'>
                    <h3 className='text-sm font-bold text-ink'>Shipping Weight &amp; Dimensions</h3>
                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
                      <input
                        type='number'
                        min={0}
                        value={shippingWeight}
                        onChange={(e) => setShippingWeight(e.target.value)}
                        placeholder='Weight (g)'
                        className={inputClass}
                      />
                      <input
                        type='number'
                        min={0}
                        value={lengthCm}
                        onChange={(e) => setLengthCm(e.target.value)}
                        placeholder='Length (cm)'
                        className={inputClass}
                      />
                      <input
                        type='number'
                        min={0}
                        value={widthCm}
                        onChange={(e) => setWidthCm(e.target.value)}
                        placeholder='Width (cm)'
                        className={inputClass}
                      />
                      <input
                        type='number'
                        min={0}
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        placeholder='Height (cm)'
                        className={inputClass}
                      />
                    </div>

                    <label className='inline-flex items-center gap-2 text-sm font-medium text-ink cursor-pointer'>
                      <input
                        type='checkbox'
                        checked={isPrimeEligible}
                        onChange={(e) => setIsPrimeEligible(e.target.checked)}
                        className='h-4 w-4 accent-brand rounded'
                      />
                      Express Dhaka Delivery Eligible
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 4 */}
              {activeTab === 'cosmetics' && (
                <div className='space-y-6'>
                  <div>
                    <p className={labelClass}>Suitable Skin Types</p>
                    <div className='flex flex-wrap gap-2 mt-2'>
                      {SKIN_TYPES.map((skin) => {
                        const active = selectedSkinTypes.includes(skin);
                        return (
                          <button
                            key={skin}
                            type='button'
                            onClick={() => handleToggleSkinType(skin)}
                            className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                              active
                                ? 'bg-brand text-brand-foreground border-brand'
                                : 'bg-surface-muted text-ink-muted border-line'
                            }`}
                          >
                            {skin}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <label htmlFor='origin' className={labelClass}>
                        Country of Origin
                      </label>
                      <input
                        id='origin'
                        type='text'
                        value={countryOfOrigin}
                        onChange={(e) => setCountryOfOrigin(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='shelfLife' className={labelClass}>
                        Shelf Life (Months)
                      </label>
                      <input
                        id='shelfLife'
                        type='number'
                        min={1}
                        value={shelfLifeMonths}
                        onChange={(e) => setShelfLifeMonths(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='ingredients' className={labelClass}>
                        Ingredients
                      </label>
                      <input
                        id='ingredients'
                        type='text'
                        value={ingredients}
                        onChange={(e) => setIngredients(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='howToUse' className={labelClass}>
                        How to Use
                      </label>
                      <input
                        id='howToUse'
                        type='text'
                        value={howToUse}
                        onChange={(e) => setHowToUse(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <label className='inline-flex items-center gap-2 text-sm font-medium text-ink cursor-pointer'>
                    <input
                      type='checkbox'
                      checked={isAuthentic}
                      onChange={(e) => setIsAuthentic(e.target.checked)}
                      className='h-4 w-4 accent-brand rounded'
                    />
                    100% Authentic &amp; Official Brand Product
                  </label>

                  <div className='rounded-2xl border border-line bg-card-lavender/40 p-4 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-bold text-ink'>Product Variations</h3>
                      <button
                        type='button'
                        onClick={handleAddVariant}
                        className='inline-flex items-center gap-1 rounded-full bg-brand text-brand-foreground px-3.5 py-1.5 text-xs font-semibold cursor-pointer'
                      >
                        <FiPlus /> Add Variation
                      </button>
                    </div>

                    {variants.map((variant, index) => (
                      <div
                        key={index}
                        className='rounded-xl border border-line bg-surface p-3 space-y-3'
                      >
                        <div className='flex items-center justify-between'>
                          <span className='text-xs font-bold text-brand'>
                            Variation #{index + 1}
                          </span>
                          <button
                            type='button'
                            onClick={() => handleRemoveVariant(index)}
                            className='text-xs text-red-600 cursor-pointer'
                          >
                            Remove
                          </button>
                        </div>
                        <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5'>
                          <input
                            type='text'
                            value={variant.sku}
                            onChange={(e) => handleVariantChange(index, 'sku', e.target.value)}
                            placeholder='SKU *'
                            className={inputClass}
                          />
                          <input
                            type='text'
                            value={variant.shade}
                            onChange={(e) => handleVariantChange(index, 'shade', e.target.value)}
                            placeholder='Shade'
                            className={inputClass}
                          />
                          <input
                            type='text'
                            value={variant.volume}
                            onChange={(e) => handleVariantChange(index, 'volume', e.target.value)}
                            placeholder='Volume'
                            className={inputClass}
                          />
                          <input
                            type='text'
                            value={variant.finish}
                            onChange={(e) => handleVariantChange(index, 'finish', e.target.value)}
                            placeholder='Finish'
                            className={inputClass}
                          />
                          <input
                            type='number'
                            min={1}
                            value={variant.price}
                            onChange={(e) => handleVariantChange(index, 'price', e.target.value)}
                            placeholder='Price *'
                            className={inputClass}
                          />
                          <input
                            type='number'
                            min={0}
                            value={variant.stock}
                            onChange={(e) => handleVariantChange(index, 'stock', e.target.value)}
                            placeholder='Stock'
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5 */}
              {activeTab === 'media' && (
                <div className='space-y-6'>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <label htmlFor='imageFile' className={labelClass}>
                        Replace Main Photo (Cloudinary)
                      </label>
                      <label
                        htmlFor='imageFile'
                        className='mt-1.5 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-muted px-4 py-6 text-sm text-ink-muted hover:border-brand cursor-pointer'
                      >
                        <FiUpload className='text-lg' />
                        <span className='truncate'>
                          {imageFile ? imageFile.name : 'Choose new photo...'}
                        </span>
                        <input
                          id='imageFile'
                          type='file'
                          accept='image/*'
                          onChange={handleFileChange}
                          className='sr-only'
                        />
                      </label>

                      <label htmlFor='videoFile' className={`${labelClass} mt-4`}>
                        Replace Demo Video (Cloudinary)
                      </label>
                      <label
                        htmlFor='videoFile'
                        className='mt-1.5 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-muted px-4 py-5 text-sm text-ink-muted hover:border-brand cursor-pointer'
                      >
                        <FiVideo className='text-lg' />
                        <span className='truncate'>
                          {videoFile ? videoFile.name : 'Choose new video...'}
                        </span>
                        <input
                          id='videoFile'
                          type='file'
                          accept='video/*'
                          onChange={handleVideoChange}
                          className='sr-only'
                        />
                      </label>
                    </div>

                    <div>
                      <label htmlFor='imageUrl' className={labelClass}>
                        Main Image URL *
                      </label>
                      <input
                        id='imageUrl'
                        type='url'
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className={inputClass}
                      />

                      <label htmlFor='galleryInput' className={`${labelClass} mt-3`}>
                        Gallery URLs (comma separated)
                      </label>
                      <input
                        id='galleryInput'
                        type='text'
                        value={galleryInput}
                        onChange={(e) => setGalleryInput(e.target.value)}
                        className={inputClass}
                      />

                      <label htmlFor='videoUrl' className={`${labelClass} mt-3`}>
                        Video URL
                      </label>
                      <input
                        id='videoUrl'
                        type='url'
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {activeVidPreview && (
                    <div className='rounded-2xl overflow-hidden border border-line bg-black'>
                      <video
                        src={activeVidPreview}
                        controls
                        className='h-48 w-full object-contain'
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Alerts */}
              {errorMessage && (
                <div
                  role='alert'
                  className='rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2'
                >
                  <FiAlertCircle className='shrink-0' />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role='status'
                  className='rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2 font-medium'
                >
                  <FiCheckCircle className='shrink-0' />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Footer Actions */}
              <div className='pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3'>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={goToPrevTab}
                    disabled={activeTabIndex === 0}
                    className='inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer'
                  >
                    <FiChevronLeft /> Previous
                  </button>
                  <button
                    type='button'
                    onClick={goToNextTab}
                    disabled={activeTabIndex === TABS.length - 1}
                    className='inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer'
                  >
                    Next <FiChevronRight />
                  </button>
                </div>

                <button
                  type='submit'
                  disabled={submitting}
                  className='rounded-full bg-brand hover:bg-brand-hover disabled:opacity-50 px-7 py-2.5 text-sm font-bold text-brand-foreground shadow-sm transition cursor-pointer'
                >
                  {submitting ? uploadStep || 'Updating...' : 'Update Product'}
                </button>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Live Preview */}
          <aside className='lg:col-span-4 rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4 lg:sticky lg:top-6'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
                Live Preview
              </span>
              <span className='rounded-full bg-brand-soft text-brand px-2.5 py-0.5 text-[11px] font-semibold'>
                {categoryName}
              </span>
            </div>

            <div className='rounded-3xl border border-line bg-card-pink/70 p-3'>
              <div className='relative overflow-hidden rounded-2xl bg-surface h-48 flex items-center justify-center'>
                {discountPct > 0 && (
                  <span className='absolute top-2 left-2 rounded-full bg-brand text-brand-foreground px-2.5 py-0.5 text-[11px] font-bold'>
                    {discountPct}% Off
                  </span>
                )}
                {activeImgPreview && (
                  <img
                    src={activeImgPreview}
                    alt={title || 'Product preview'}
                    className='h-full w-full object-cover'
                  />
                )}
              </div>

              <div className='pt-3 px-1 space-y-1'>
                <p className='text-[11px] font-semibold uppercase tracking-wide text-brand'>
                  {brand || 'Brand'}
                </p>
                <h3 className='font-display text-base font-bold text-ink line-clamp-2'>
                  {title || 'Product Title'}
                </h3>
                <div className='flex items-baseline gap-2 pt-1'>
                  <span className='text-lg font-bold text-ink'>
                    ৳ {displayPrice.toLocaleString()}
                  </span>
                  {discountPct > 0 && (
                    <del className='text-xs text-ink-muted'>৳ {parsedBase.toLocaleString()}</del>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </form>
      </section>
    </AdminCheck>
  );
}

// ============================================================================
// Exported Page Wrapped in Suspense for Next.js 16 `cacheComponents`
// ============================================================================

export default function EditProductPage(): ReactElement {
  return (
    <Suspense fallback={<Loading message='Loading editor...' />}>
      <EditProductContent />
    </Suspense>
  );
}
