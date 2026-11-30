'use client';

import type { ChangeEvent, FormEvent, ReactElement } from 'react';
import { useEffect, useState } from 'react';
import {
  FiAlertCircle,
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
import AdminCheck from '@/app/Auth/Admin/AdminCheck';
import type { InventoryStatus, SkinType } from '@/models/productsSchema';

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

const SKIN_TYPES: SkinType[] = [
  'All',
  'Oily',
  'Dry',
  'Combination',
  'Sensitive',
  'Normal',
];

const INVENTORY_STATUSES: InventoryStatus[] = [
  'In Stock',
  'Out of Stock',
  'Discontinued',
];

function generateDefaultSku(): string {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `CP-${randomDigits}`;
}

// ============================================================================
// Component
// ============================================================================

export default function AddProductPage(): ReactElement {
  const [activeTab, setActiveTab] = useState<TabId>('vital');

  // 1. Vital Info & Identification
  const [title, setTitle] = useState<string>('');
  const [brand, setBrand] = useState<string>('');
  const [sku, setSku] = useState<string>('');
  const [asin, setAsin] = useState<string>('');
  const [gtin, setGtin] = useState<string>('');
  const [categoryName, setCategoryName] = useState<string>('Skincare');
  const [tagsInput, setTagsInput] = useState<string>('');

  // Generate initial SKU safely on client after mount (Next.js 16 cacheComponents safe)
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setSku((prev) => prev || generateDefaultSku());
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  // 2. Description, Bullet Points & Specs
  const [description, setDescription] = useState<string>('');
  const [bulletPoints, setBulletPoints] = useState<string[]>(['', '']);
  const [specifications, setSpecifications] = useState<SpecificationRow[]>([
    { key: 'Volume / Weight', value: '' },
    { key: 'Finish / Texture', value: '' },
  ]);

  // 3. Offer, Inventory & Shipping
  const [basePrice, setBasePrice] = useState<string>('');
  const [discountPrice, setDiscountPrice] = useState<string>('');
  const [stock, setStock] = useState<string>('25');
  const [inventoryStatus, setInventoryStatus] =
    useState<InventoryStatus>('In Stock');
  const [shippingWeight, setShippingWeight] = useState<string>('');
  const [lengthCm, setLengthCm] = useState<string>('');
  const [widthCm, setWidthCm] = useState<string>('');
  const [heightCm, setHeightCm] = useState<string>('');
  const [isPrimeEligible, setIsPrimeEligible] = useState<boolean>(true);

  // 4. Cosmetics Details & Variations
  const [selectedSkinTypes, setSelectedSkinTypes] = useState<SkinType[]>(['All']);
  const [countryOfOrigin, setCountryOfOrigin] = useState<string>('South Korea');
  const [shelfLifeMonths, setShelfLifeMonths] = useState<string>('24');
  const [ingredients, setIngredients] = useState<string>('');
  const [howToUse, setHowToUse] = useState<string>('');
  const [isAuthentic, setIsAuthentic] = useState<boolean>(true);
  const [variants, setVariants] = useState<VariantFormRow[]>([]);

  // 5. Media (Cloudinary Image & Video)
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

  // Tab navigation helpers
  const activeTabIndex = TABS.findIndex((t) => t.id === activeTab);
  const goToPrevTab = (): void => {
    if (activeTabIndex > 0) setActiveTab(TABS[activeTabIndex - 1].id);
  };
  const goToNextTab = (): void => {
    if (activeTabIndex < TABS.length - 1) setActiveTab(TABS[activeTabIndex + 1].id);
  };

  // Skin Type toggle
  const handleToggleSkinType = (skin: SkinType): void => {
    setSelectedSkinTypes((prev) =>
      prev.includes(skin) ? prev.filter((item) => item !== skin) : [...prev, skin]
    );
  };

  // Bullet Points handlers
  const handleBulletChange = (index: number, value: string): void => {
    setBulletPoints((prev) => prev.map((item, i) => (i === index ? value : item)));
  };
  const handleAddBullet = (): void => setBulletPoints((prev) => [...prev, '']);
  const handleRemoveBullet = (index: number): void => {
    setBulletPoints((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : ['']
    );
  };

  // Specifications handlers
  const handleSpecChange = (
    index: number,
    field: 'key' | 'value',
    value: string
  ): void => {
    setSpecifications((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };
  const handleAddSpec = (): void => {
    setSpecifications((prev) => [...prev, { key: '', value: '' }]);
  };
  const handleRemoveSpec = (index: number): void => {
    setSpecifications((prev) => prev.filter((_, i) => i !== index));
  };

  // Variations handlers
  const handleAddVariant = (): void => {
    setVariants((prev) => [
      ...prev,
      {
        sku: `${sku || generateDefaultSku()}-V${prev.length + 1}`,
        shade: '',
        volume: '',
        finish: '',
        price: basePrice || '',
        stock: '10',
        imageUrl: '',
      },
    ]);
  };

  const handleVariantChange = (
    index: number,
    field: keyof VariantFormRow,
    value: string
  ): void => {
    setVariants((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveVariant = (index: number): void => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // File change handlers with instant preview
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

  // Direct signed upload to Cloudinary via `/api/products/upload`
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
      }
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

  // Publish product to MongoDB (`/api/products/add`)
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const parsedBasePrice = Number(basePrice);
    const parsedDiscountPrice = discountPrice ? Number(discountPrice) : undefined;
    const parsedStock = Number(stock || 0);
    const finalSku = (sku.trim() || generateDefaultSku()).toUpperCase();

    if (!title.trim() || !brand.trim()) {
      setActiveTab('vital');
      setErrorMessage('Vital Info: Product Title and Brand Name are required.');
      return;
    }

    if (!description.trim()) {
      setActiveTab('description');
      setErrorMessage('Description: Please enter a Product Description.');
      return;
    }

    if (!Number.isFinite(parsedBasePrice) || parsedBasePrice <= 0) {
      setActiveTab('offer');
      setErrorMessage('Offer: Please enter a valid Regular Price in BDT.');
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
      setErrorMessage(
        'Images & Video: Please upload a Main Photo or paste an Image URL.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let finalMainImage = imageUrl.trim();
      if (imageFile) {
        setUploadStep('Uploading main image to Cloudinary...');
        finalMainImage = await uploadToCloudinary(imageFile);
      }

      let finalVideoUrl = videoUrl.trim();
      if (videoFile) {
        setUploadStep('Uploading demo video to Cloudinary...');
        finalVideoUrl = await uploadToCloudinary(videoFile);
      }

      setUploadStep('Publishing listing to Cosmetik Point...');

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

      const productPayload = {
        title: title.trim(),
        brand: brand.trim(),
        sku: finalSku,
        ...(asin.trim() ? { asin: asin.trim().toUpperCase() } : {}),
        ...(gtin.trim() ? { gtin: gtin.trim() } : {}),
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
        ...(finalVideoUrl ? { videoUrl: finalVideoUrl } : {}),
        specifications: cleanedSpecs,
        cosmeticsDetails: {
          skinType:
            selectedSkinTypes.length > 0
              ? selectedSkinTypes
              : (['All'] as SkinType[]),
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

      const res = await fetch('/api/products/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productPayload),
      });

      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Failed to publish product.');
      }

      setSuccessMessage('Product published to Cosmetik Point catalog!');

      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (videoPreview) URL.revokeObjectURL(videoPreview);

      setTitle('');
      setBrand('');
      setSku(generateDefaultSku());
      setAsin('');
      setGtin('');
      setTagsInput('');
      setDescription('');
      setBulletPoints(['', '']);
      setBasePrice('');
      setDiscountPrice('');
      setStock('25');
      setShippingWeight('');
      setLengthCm('');
      setWidthCm('');
      setHeightCm('');
      setIngredients('');
      setHowToUse('');
      setVariants([]);
      setImageFile(null);
      setImagePreview('');
      setImageUrl('');
      setGalleryInput('');
      setVideoFile(null);
      setVideoPreview('');
      setVideoUrl('');
      setActiveTab('vital');
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not publish product.'
      );
    } finally {
      setSubmitting(false);
      setUploadStep('');
    }
  };

  // Live preview & Amazon Listing Quality Score calculation
  const activeImgPreview = imagePreview || imageUrl.trim();
  const activeVidPreview = videoPreview || videoUrl.trim();
  const parsedBase = Number(basePrice || 0);
  const parsedOffer = Number(discountPrice || 0);
  const displayPrice =
    parsedOffer > 0 && parsedOffer < parsedBase ? parsedOffer : parsedBase;
  const discountPct =
    parsedBase > 0 && parsedOffer > 0 && parsedOffer < parsedBase
      ? Math.round(((parsedBase - parsedOffer) / parsedBase) * 100)
      : 0;

  const qualityChecks = [
    { label: 'Title & Brand added', done: Boolean(title.trim() && brand.trim()) },
    { label: 'Unique SKU assigned', done: Boolean(sku.trim()) },
    {
      label: '2+ Bullet Points ("About this item")',
      done: bulletPoints.filter((b) => b.trim()).length >= 2,
    },
    { label: 'Valid BDT Price set', done: parsedBase > 0 },
    { label: 'Main Product Photo ready', done: Boolean(activeImgPreview) },
  ];
  const completedCount = qualityChecks.filter((c) => c.done).length;
  const qualityScore = Math.round((completedCount / qualityChecks.length) * 100);

  const inputClass =
    'mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition';
  const labelClass = 'block text-xs font-semibold text-ink';

  return (
    <AdminCheck>
      <section className='max-w-7xl mx-auto font-sans pb-12 space-y-6'>
        {/* Top Amazon Seller Central Bar */}
        <div className='rounded-2xl border border-line bg-surface p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4'>
          <div>
            <p className='text-xs font-semibold text-ink-muted uppercase tracking-wider'>
              Seller Central &bull; Catalog &bull; Add a Product
            </p>
            <h1 className='font-display text-2xl font-bold text-ink mt-0.5'>
              Add a Cosmetic Product
            </h1>
          </div>

          <div className='flex items-center gap-3'>
            <div className='rounded-xl bg-brand-soft border border-line px-3.5 py-2 text-right'>
              <p className='text-[10px] font-bold uppercase tracking-wider text-ink-muted'>
                Listing Quality
              </p>
              <p className='text-sm font-bold text-brand'>{qualityScore}% Ready</p>
            </div>
          </div>
        </div>

        {/* Amazon-Style 2-Column Workspace */}
        <form
          onSubmit={handleSubmit}
          className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
        >
          {/* Left 8 Cols: Tabbed Seller Central Form */}
          <div className='lg:col-span-8 rounded-2xl border border-line bg-surface shadow-xs overflow-hidden'>
            {/* Amazon Horizontal Section Tabs */}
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
              {/* TAB 1: VITAL INFO */}
              {activeTab === 'vital' && (
                <div className='space-y-4'>
                  <div className='border-b border-line pb-2'>
                    <h2 className='font-display text-lg font-bold text-ink'>
                      Vital Product Information
                    </h2>
                    <p className='text-xs text-ink-muted'>
                      Core catalog identifiers displayed at the top of the product
                      listing.
                    </p>
                  </div>

                  <div>
                    <label htmlFor='title' className={labelClass}>
                      Item Name / Product Title *
                    </label>
                    <input
                      id='title'
                      type='text'
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder='e.g. COSRX Advanced Snail 96 Mucin Power Essence (100ml)'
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
                        placeholder='e.g. COSRX, MAC, Cosmetik Point'
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor='categoryName' className={labelClass}>
                        Product Category *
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
                        placeholder='CP-102938'
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor='asin' className={labelClass}>
                        ASIN (Optional)
                      </label>
                      <input
                        id='asin'
                        type='text'
                        value={asin}
                        onChange={(e) => setAsin(e.target.value)}
                        placeholder='B08CP12345'
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor='gtin' className={labelClass}>
                        UPC / EAN / GTIN (Optional)
                      </label>
                      <input
                        id='gtin'
                        type='text'
                        value={gtin}
                        onChange={(e) => setGtin(e.target.value)}
                        placeholder='8809598450011'
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor='tags' className={labelClass}>
                      Search Keywords / Tags (comma separated)
                    </label>
                    <input
                      id='tags'
                      type='text'
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder='korean skincare, hydrating serum, glass skin'
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: DESCRIPTION & BULLETS */}
              {activeTab === 'description' && (
                <div className='space-y-6'>
                  <div className='border-b border-line pb-2'>
                    <h2 className='font-display text-lg font-bold text-ink'>
                      Description &amp; About This Item
                    </h2>
                    <p className='text-xs text-ink-muted'>
                      Amazon-style bullet points appear right next to the main
                      product photo.
                    </p>
                  </div>

                  <div>
                    <label htmlFor='description' className={labelClass}>
                      Product Description *
                    </label>
                    <textarea
                      id='description'
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder='Describe key benefits, texture, finish, and why customers love it...'
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  {/* Bullet Points */}
                  <div className='rounded-2xl border border-line bg-card-pink/40 p-4 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-bold text-ink'>
                        Key Product Features (Bullet Points)
                      </h3>
                      <button
                        type='button'
                        onClick={handleAddBullet}
                        className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold hover:bg-brand hover:text-brand-foreground transition cursor-pointer'
                      >
                        <FiPlus /> Add Bullet
                      </button>
                    </div>

                    {bulletPoints.map((point, index) => (
                      <div key={index} className='flex items-center gap-2'>
                        <input
                          type='text'
                          value={point}
                          onChange={(e) =>
                            handleBulletChange(index, e.target.value)
                          }
                          placeholder={`Bullet point ${index + 1} (e.g. Long-lasting smudge-proof matte formula)`}
                          className='w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
                        />
                        <button
                          type='button'
                          aria-label='Remove bullet'
                          onClick={() => handleRemoveBullet(index)}
                          className='p-2 text-ink-muted hover:text-red-600 cursor-pointer'
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Technical Specifications */}
                  <div className='rounded-2xl border border-line bg-card-mint/40 p-4 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-bold text-ink'>
                        Technical Specifications Table
                      </h3>
                      <button
                        type='button'
                        onClick={handleAddSpec}
                        className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold hover:bg-brand hover:text-brand-foreground transition cursor-pointer'
                      >
                        <FiPlus /> Add Row
                      </button>
                    </div>

                    {specifications.map((spec, index) => (
                      <div key={index} className='flex items-center gap-2'>
                        <input
                          type='text'
                          value={spec.key}
                          onChange={(e) =>
                            handleSpecChange(index, 'key', e.target.value)
                          }
                          placeholder='Attribute (e.g. Volume)'
                          className='w-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
                        />
                        <input
                          type='text'
                          value={spec.value}
                          onChange={(e) =>
                            handleSpecChange(index, 'value', e.target.value)
                          }
                          placeholder='Value (e.g. 100ml)'
                          className='w-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
                        />
                        <button
                          type='button'
                          aria-label='Remove spec'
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

              {/* TAB 3: OFFER & SHIPPING */}
              {activeTab === 'offer' && (
                <div className='space-y-6'>
                  <div className='border-b border-line pb-2'>
                    <h2 className='font-display text-lg font-bold text-ink'>
                      Offer, Pricing &amp; Fulfillment (BDT ৳)
                    </h2>
                    <p className='text-xs text-ink-muted'>
                      Set retail pricing in Bangladesh Taka, inventory count, and
                      parcel dimensions.
                    </p>
                  </div>

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <label htmlFor='basePrice' className={labelClass}>
                        Your Price / Regular Price (৳ BDT) *
                      </label>
                      <input
                        id='basePrice'
                        type='number'
                        min={1}
                        value={basePrice}
                        onChange={(e) => setBasePrice(e.target.value)}
                        placeholder='1450'
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor='discountPrice' className={labelClass}>
                        Sale / Offer Price (৳ BDT)
                      </label>
                      <input
                        id='discountPrice'
                        type='number'
                        min={0}
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value)}
                        placeholder='1190'
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor='stock' className={labelClass}>
                        Available Quantity
                      </label>
                      <input
                        id='stock'
                        type='number'
                        min={0}
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        placeholder='25'
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor='inventoryStatus' className={labelClass}>
                        Fulfillment Status
                      </label>
                      <select
                        id='inventoryStatus'
                        value={inventoryStatus}
                        onChange={(e) =>
                          setInventoryStatus(e.target.value as InventoryStatus)
                        }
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
                    <h3 className='text-sm font-bold text-ink'>
                      Package Weight &amp; Dimensions
                    </h3>

                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
                      <div>
                        <label htmlFor='weight' className={labelClass}>
                          Weight (grams)
                        </label>
                        <input
                          id='weight'
                          type='number'
                          min={0}
                          value={shippingWeight}
                          onChange={(e) => setShippingWeight(e.target.value)}
                          placeholder='220'
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor='lengthCm' className={labelClass}>
                          Length (cm)
                        </label>
                        <input
                          id='lengthCm'
                          type='number'
                          min={0}
                          value={lengthCm}
                          onChange={(e) => setLengthCm(e.target.value)}
                          placeholder='15'
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor='widthCm' className={labelClass}>
                          Width (cm)
                        </label>
                        <input
                          id='widthCm'
                          type='number'
                          min={0}
                          value={widthCm}
                          onChange={(e) => setWidthCm(e.target.value)}
                          placeholder='6'
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor='heightCm' className={labelClass}>
                          Height (cm)
                        </label>
                        <input
                          id='heightCm'
                          type='number'
                          min={0}
                          value={heightCm}
                          onChange={(e) => setHeightCm(e.target.value)}
                          placeholder='5'
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <label className='inline-flex items-center gap-2 text-sm font-medium text-ink cursor-pointer'>
                      <input
                        type='checkbox'
                        checked={isPrimeEligible}
                        onChange={(e) => setIsPrimeEligible(e.target.checked)}
                        className='h-4 w-4 accent-brand rounded'
                      />
                      Prime / Express Same-Day Dhaka Delivery Eligible
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 4: COSMETICS DETAILS & VARIATIONS */}
              {activeTab === 'cosmetics' && (
                <div className='space-y-6'>
                  <div className='border-b border-line pb-2'>
                    <h2 className='font-display text-lg font-bold text-ink'>
                      Cosmetics Attributes &amp; Variations
                    </h2>
                    <p className='text-xs text-ink-muted'>
                      Specify skin suitability, origin, and optional shade/volume
                      child variants.
                    </p>
                  </div>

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
                                : 'bg-surface-muted text-ink-muted border-line hover:border-brand'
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
                        placeholder='South Korea / France / USA'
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
                        placeholder='24'
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor='ingredients' className={labelClass}>
                        Key Ingredients
                      </label>
                      <input
                        id='ingredients'
                        type='text'
                        value={ingredients}
                        onChange={(e) => setIngredients(e.target.value)}
                        placeholder='Niacinamide, Snail Secretion Filtrate, Vitamin E'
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
                        placeholder='Apply 2-3 drops gently after toning'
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

                  {/* Amazon Child Variations Builder */}
                  <div className='rounded-2xl border border-line bg-card-lavender/40 p-4 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <h3 className='text-sm font-bold text-ink'>
                          Product Variations (Shades / Volumes)
                        </h3>
                        <p className='text-xs text-ink-muted'>
                          Optional: Add multiple shades or pack sizes under this
                          listing.
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={handleAddVariant}
                        className='inline-flex items-center gap-1 rounded-full bg-brand text-brand-foreground px-3.5 py-1.5 text-xs font-semibold hover:bg-brand-hover transition cursor-pointer'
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
                            className='text-xs text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer'
                          >
                            <FiTrash2 /> Remove
                          </button>
                        </div>

                        <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5'>
                          <input
                            type='text'
                            value={variant.sku}
                            onChange={(e) =>
                              handleVariantChange(index, 'sku', e.target.value)
                            }
                            placeholder='Variant SKU *'
                            className={inputClass}
                          />
                          <input
                            type='text'
                            value={variant.shade}
                            onChange={(e) =>
                              handleVariantChange(index, 'shade', e.target.value)
                            }
                            placeholder='Shade (e.g. Ruby Rose)'
                            className={inputClass}
                          />
                          <input
                            type='text'
                            value={variant.volume}
                            onChange={(e) =>
                              handleVariantChange(index, 'volume', e.target.value)
                            }
                            placeholder='Volume (e.g. 50ml)'
                            className={inputClass}
                          />
                          <input
                            type='text'
                            value={variant.finish}
                            onChange={(e) =>
                              handleVariantChange(index, 'finish', e.target.value)
                            }
                            placeholder='Finish (e.g. Matte)'
                            className={inputClass}
                          />
                          <input
                            type='number'
                            min={1}
                            value={variant.price}
                            onChange={(e) =>
                              handleVariantChange(index, 'price', e.target.value)
                            }
                            placeholder='Price (৳) *'
                            className={inputClass}
                          />
                          <input
                            type='number'
                            min={0}
                            value={variant.stock}
                            onChange={(e) =>
                              handleVariantChange(index, 'stock', e.target.value)
                            }
                            placeholder='Stock'
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: IMAGES & VIDEO (CLOUDINARY) */}
              {activeTab === 'media' && (
                <div className='space-y-6'>
                  <div className='border-b border-line pb-2'>
                    <h2 className='font-display text-lg font-bold text-ink'>
                      Product Images &amp; Video (Cloudinary)
                    </h2>
                    <p className='text-xs text-ink-muted'>
                      Upload high-resolution photos on a clean background and an
                      optional demo video.
                    </p>
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <label htmlFor='imageFile' className={labelClass}>
                        Upload Main Photo *
                      </label>
                      <label
                        htmlFor='imageFile'
                        className='mt-1.5 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-muted px-4 py-6 text-sm text-ink-muted hover:border-brand hover:text-brand transition cursor-pointer'
                      >
                        <FiUpload className='text-lg' />
                        <span className='truncate'>
                          {imageFile ? imageFile.name : 'Choose product photo...'}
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
                        Upload Demo Video (Optional)
                      </label>
                      <label
                        htmlFor='videoFile'
                        className='mt-1.5 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-muted px-4 py-5 text-sm text-ink-muted hover:border-brand hover:text-brand transition cursor-pointer'
                      >
                        <FiVideo className='text-lg' />
                        <span className='truncate'>
                          {videoFile ? videoFile.name : 'Choose MP4/WebM clip...'}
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
                        Or Paste Main Image URL
                      </label>
                      <div className='relative'>
                        <FiImage className='absolute left-3.5 top-5 text-ink-muted' />
                        <input
                          id='imageUrl'
                          type='url'
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder='https://res.cloudinary.com/...'
                          className={`${inputClass} pl-10`}
                        />
                      </div>

                      <label htmlFor='galleryInput' className={`${labelClass} mt-3`}>
                        Additional Gallery URLs (comma separated)
                      </label>
                      <input
                        id='galleryInput'
                        type='text'
                        value={galleryInput}
                        onChange={(e) => setGalleryInput(e.target.value)}
                        placeholder='https://..., https://...'
                        className={inputClass}
                      />

                      <label htmlFor='videoUrl' className={`${labelClass} mt-3`}>
                        Or Paste Video URL (Optional)
                      </label>
                      <div className='relative'>
                        <FiVideo className='absolute left-3.5 top-5 text-ink-muted' />
                        <input
                          id='videoUrl'
                          type='url'
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder='https://res.cloudinary.com/.../video/upload/...'
                          className={`${inputClass} pl-10`}
                        />
                      </div>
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

              {/* Feedback Alerts */}
              {errorMessage && (
                <div
                  role='alert'
                  className='rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2'
                >
                  <FiAlertCircle className='shrink-0 text-base' />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role='status'
                  className='rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2 font-medium'
                >
                  <FiCheckCircle className='shrink-0 text-base' />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Bottom Stepper & Save Bar */}
              <div className='pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3'>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={goToPrevTab}
                    disabled={activeTabIndex === 0}
                    className='inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink disabled:opacity-40 hover:border-brand cursor-pointer'
                  >
                    <FiChevronLeft /> Previous
                  </button>
                  <button
                    type='button'
                    onClick={goToNextTab}
                    disabled={activeTabIndex === TABS.length - 1}
                    className='inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-semibold text-ink disabled:opacity-40 hover:border-brand cursor-pointer'
                  >
                    Next <FiChevronRight />
                  </button>
                </div>

                <button
                  type='submit'
                  disabled={submitting}
                  className='rounded-full bg-brand hover:bg-brand-hover disabled:opacity-50 px-7 py-2.5 text-sm font-bold text-brand-foreground shadow-sm transition cursor-pointer'
                >
                  {submitting
                    ? uploadStep || 'Publishing...'
                    : 'Save & Publish Product'}
                </button>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Amazon Live Storefront Card Preview & Quality Checklist */}
          <aside className='lg:col-span-4 space-y-5 lg:sticky lg:top-6'>
            {/* Storefront Preview Card */}
            <div className='rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
                  Live Store Preview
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
                  {activeImgPreview ? (
                    <img
                      src={activeImgPreview}
                      alt='Storefront preview'
                      className='h-full w-full object-cover'
                    />
                  ) : (
                    <div className='text-center text-ink-muted text-xs px-4'>
                      <FiImage className='mx-auto text-2xl mb-1 opacity-60' />
                      Upload photo in Tab 5 to preview
                    </div>
                  )}
                </div>

                <div className='pt-3 px-1 space-y-1'>
                  <p className='text-[11px] font-semibold uppercase tracking-wide text-brand'>
                    {brand.trim() || 'Brand Name'}
                  </p>
                  <h3 className='font-display text-base font-bold text-ink line-clamp-2'>
                    {title.trim() || 'Your Cosmetic Product Title'}
                  </h3>

                  <div className='flex items-baseline gap-2 pt-1'>
                    <span className='text-lg font-bold text-ink'>
                      ৳ {displayPrice > 0 ? displayPrice.toLocaleString() : '0'}
                    </span>
                    {discountPct > 0 && (
                      <del className='text-xs text-ink-muted'>
                        ৳ {parsedBase.toLocaleString()}
                      </del>
                    )}
                  </div>

                  <div className='flex items-center justify-between pt-1 text-[11px] text-ink-muted'>
                    <span>SKU: {sku || 'Pending'}</span>
                    <span className='text-emerald-700 font-semibold'>
                      {inventoryStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Amazon Listing Checklist */}
            <div className='rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-3'>
              <h3 className='font-display text-base font-bold text-ink'>
                Listing Checklist ({completedCount}/{qualityChecks.length})
              </h3>
              <ul className='space-y-2'>
                {qualityChecks.map((check) => (
                  <li
                    key={check.label}
                    className={`flex items-center gap-2 text-xs ${
                      check.done
                        ? 'text-emerald-700 font-medium'
                        : 'text-ink-muted'
                    }`}
                  >
                    <FiCheckCircle
                      className={
                        check.done ? 'text-emerald-600 shrink-0' : 'opacity-30 shrink-0'
                      }
                    />
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </form>
      </section>
    </AdminCheck>
  );
}
