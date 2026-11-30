'use client';

import type { ChangeEvent, FormEvent, ReactElement } from 'react';
import { useState } from 'react';
import { FiCheckCircle, FiImage, FiPlus, FiTrash2, FiUpload } from 'react-icons/fi';
import AdminCheck from '@/app/Auth/Admin/AdminCheck';
import type { InventoryStatus, SkinType } from '@/models/productsSchema';

// ============================================================================
// Types & Constants
// ============================================================================

interface SpecificationRow {
  key: string;
  value: string;
}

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
  // 1. Basic & Identification
  const [title, setTitle] = useState<string>('');
  const [brand, setBrand] = useState<string>('');
  const [sku, setSku] = useState<string>(() => generateDefaultSku());
  const [categoryName, setCategoryName] = useState<string>('Skincare');
  const [tagsInput, setTagsInput] = useState<string>('');
  const [description, setDescription] = useState<string>('');

  // 2. Pricing & Stock (BDT)
  const [basePrice, setBasePrice] = useState<string>('');
  const [discountPrice, setDiscountPrice] = useState<string>('');
  const [stock, setStock] = useState<string>('10');
  const [inventoryStatus, setInventoryStatus] =
    useState<InventoryStatus>('In Stock');

  // 3. Bullet Points & Specifications
  const [bulletPoints, setBulletPoints] = useState<string[]>(['']);
  const [specifications, setSpecifications] = useState<SpecificationRow[]>([
    { key: 'Volume / Weight', value: '' },
    { key: 'Shade / Finish', value: '' },
  ]);

  // 4. Cosmetics Details
  const [selectedSkinTypes, setSelectedSkinTypes] = useState<SkinType[]>(['All']);
  const [countryOfOrigin, setCountryOfOrigin] = useState<string>('South Korea');
  const [shelfLifeMonths, setShelfLifeMonths] = useState<string>('24');
  const [ingredients, setIngredients] = useState<string>('');
  const [howToUse, setHowToUse] = useState<string>('');
  const [isAuthentic, setIsAuthentic] = useState<boolean>(true);
  const [isPrimeEligible, setIsPrimeEligible] = useState<boolean>(false);

  // 5. Media & Form Status
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [galleryInput, setGalleryInput] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  // Toggle skin type pill
  const handleToggleSkinType = (skin: SkinType): void => {
    setSelectedSkinTypes((prev) =>
      prev.includes(skin) ? prev.filter((item) => item !== skin) : [...prev, skin]
    );
  };

  // Bullet points handlers
  const handleBulletChange = (index: number, value: string): void => {
    setBulletPoints((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddBullet = (): void => {
    setBulletPoints((prev) => [...prev, '']);
  };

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

  // Image file selection handler
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0] ?? null;
    setImageFile(file);
  };

  // Upload local image to ImgBB if file selected
  const uploadToImgbb = async (file: File): Promise<string> => {
    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey) {
      throw new Error(
        'Missing NEXT_PUBLIC_IMGBB_API_KEY in .env (or paste an image URL directly).'
      );
    }

    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const result = (await response.json()) as {
      success?: boolean;
      data?: { url?: string };
      error?: { message?: string };
    };

    if (!response.ok || !result.success || !result.data?.url) {
      throw new Error(result.error?.message || 'Image upload to ImgBB failed.');
    }

    return result.data.url;
  };

  // Submit new product to `/api/products/add`
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const parsedBasePrice = Number(basePrice);
    const parsedDiscountPrice = discountPrice ? Number(discountPrice) : undefined;
    const parsedStock = Number(stock || 0);

    if (!title.trim() || !brand.trim() || !sku.trim() || !description.trim()) {
      setErrorMessage('Title, Brand, SKU, and Description are required.');
      return;
    }

    if (!Number.isFinite(parsedBasePrice) || parsedBasePrice <= 0) {
      setErrorMessage('Please enter a valid Base Price in BDT.');
      return;
    }

    if (!imageFile && !imageUrl.trim()) {
      setErrorMessage('Please upload a product image or paste an image URL.');
      return;
    }

    setSubmitting(true);
    try {
      const finalMainImage = imageFile
        ? await uploadToImgbb(imageFile)
        : imageUrl.trim();

      const galleryUrls = galleryInput
        .split(',')
        .map((url) => url.trim())
        .filter(Boolean);

      const tags = tagsInput
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);

      const cleanedBullets = bulletPoints
        .map((b) => b.trim())
        .filter(Boolean);

      const cleanedSpecs = specifications
        .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
        .filter((s) => s.key && s.value);

      const productPayload = {
        title: title.trim(),
        brand: brand.trim(),
        sku: sku.trim().toUpperCase(),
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
        specifications: cleanedSpecs,
        cosmeticsDetails: {
          skinType:
            selectedSkinTypes.length > 0 ? selectedSkinTypes : (['All'] as SkinType[]),
          ingredients: ingredients.trim() || undefined,
          howToUse: howToUse.trim() || undefined,
          countryOfOrigin: countryOfOrigin.trim() || undefined,
          shelfLifeMonths: shelfLifeMonths ? Number(shelfLifeMonths) : undefined,
          isAuthentic,
        },
        shipping: {
          isPrimeEligible,
        },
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
        throw new Error(data.error || data.message || 'Failed to add product.');
      }

      setSuccessMessage('Cosmetic product added to Cosmetik Point catalog!');

      // Reset form for next item
      setTitle('');
      setBrand('');
      setSku(generateDefaultSku());
      setTagsInput('');
      setDescription('');
      setBasePrice('');
      setDiscountPrice('');
      setStock('10');
      setBulletPoints(['']);
      setIngredients('');
      setHowToUse('');
      setImageFile(null);
      setImageUrl('');
      setGalleryInput('');
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not upload product.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-2xl border border-line bg-surface-muted px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition';
  const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-ink-muted';

  return (
    <AdminCheck>
      <section className='max-w-5xl mx-auto font-sans pb-12'>
        <div className='rounded-3xl border border-line bg-surface shadow-sm overflow-hidden'>
          {/* Form Header */}
          <div className='bg-brand-soft/70 border-b border-line px-6 py-5'>
            <span className='inline-block rounded-full bg-brand px-3 py-0.5 text-[11px] font-bold text-brand-foreground uppercase tracking-wider mb-1'>
              Cosmetik Point Catalog
            </span>
            <h1 className='font-display text-2xl sm:text-3xl font-bold text-ink'>
              Add New Cosmetic Product
            </h1>
            <p className='text-sm text-ink-muted mt-0.5'>
              Add skincare, makeup, haircare, or gift sets matching your store
              schema.
            </p>
          </div>

          <form onSubmit={handleSubmit} className='p-6 sm:p-8 space-y-8'>
            {/* 1. Basic Information */}
            <div className='space-y-4'>
              <h2 className='font-display text-lg font-bold text-ink border-b border-line pb-2'>
                1. Basic Information
              </h2>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <label htmlFor='title' className={labelClass}>
                    Product Title *
                  </label>
                  <input
                    id='title'
                    type='text'
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder='e.g. Luxury Matte Lipstick Set'
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor='brand' className={labelClass}>
                    Brand Name *
                  </label>
                  <input
                    id='brand'
                    type='text'
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder='e.g. COSRX, MAC, Cosmetik Point'
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor='sku' className={labelClass}>
                    SKU (Unique Code) *
                  </label>
                  <input
                    id='sku'
                    type='text'
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder='e.g. CP-102938'
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor='categoryName' className={labelClass}>
                    Cosmetics Category *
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

              <div>
                <label htmlFor='tags' className={labelClass}>
                  Search Tags (comma separated)
                </label>
                <input
                  id='tags'
                  type='text'
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder='lipstick, matte, waterproof, gift-set'
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor='description' className={labelClass}>
                  Product Description *
                </label>
                <textarea
                  id='description'
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder='Write rich product benefits, texture, and finish...'
                  className={`${inputClass} resize-y`}
                />
              </div>
            </div>

            {/* 2. Pricing & Inventory */}
            <div className='space-y-4'>
              <h2 className='font-display text-lg font-bold text-ink border-b border-line pb-2'>
                2. Pricing &amp; Inventory (BDT ৳)
              </h2>

              <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                <div>
                  <label htmlFor='basePrice' className={labelClass}>
                    Regular Price (৳) *
                  </label>
                  <input
                    id='basePrice'
                    type='number'
                    min={1}
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    placeholder='1250'
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor='discountPrice' className={labelClass}>
                    Offer Price (৳)
                  </label>
                  <input
                    id='discountPrice'
                    type='number'
                    min={0}
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    placeholder='990'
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
                    placeholder='25'
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor='inventoryStatus' className={labelClass}>
                    Stock Status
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
            </div>

            {/* 3. Cosmetics Details & Skin Type */}
            <div className='space-y-4'>
              <h2 className='font-display text-lg font-bold text-ink border-b border-line pb-2'>
                3. Cosmetics Details
              </h2>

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

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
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
                    placeholder='Niacinamide, Hyaluronic Acid, Vitamin E'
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
                    placeholder='Apply evenly after cleansing morning & night'
                    className={inputClass}
                  />
                </div>
              </div>

              <div className='flex flex-wrap gap-6 pt-1'>
                <label className='inline-flex items-center gap-2 text-sm text-ink cursor-pointer'>
                  <input
                    type='checkbox'
                    checked={isAuthentic}
                    onChange={(e) => setIsAuthentic(e.target.checked)}
                    className='h-4 w-4 accent-brand rounded'
                  />
                  100% Authentic Guaranteed
                </label>

                <label className='inline-flex items-center gap-2 text-sm text-ink cursor-pointer'>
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

            {/* 4. Bullet Points & Specifications */}
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
              {/* Bullet Points */}
              <div className='space-y-3 rounded-2xl border border-line bg-card-pink/40 p-4'>
                <div className='flex items-center justify-between'>
                  <h3 className='font-display text-base font-bold text-ink'>
                    About This Item (Bullet Points)
                  </h3>
                  <button
                    type='button'
                    onClick={handleAddBullet}
                    className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold hover:bg-brand hover:text-brand-foreground transition cursor-pointer'
                  >
                    <FiPlus /> Add Line
                  </button>
                </div>

                {bulletPoints.map((point, index) => (
                  <div key={index} className='flex items-center gap-2'>
                    <input
                      type='text'
                      value={point}
                      onChange={(e) => handleBulletChange(index, e.target.value)}
                      placeholder={`Feature point ${index + 1}`}
                      className='w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
                    />
                    <button
                      type='button'
                      aria-label='Remove feature point'
                      onClick={() => handleRemoveBullet(index)}
                      className='p-2 text-ink-muted hover:text-red-600 cursor-pointer'
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                ))}
              </div>

              {/* Specifications */}
              <div className='space-y-3 rounded-2xl border border-line bg-card-mint/40 p-4'>
                <div className='flex items-center justify-between'>
                  <h3 className='font-display text-base font-bold text-ink'>
                    Specifications
                  </h3>
                  <button
                    type='button'
                    onClick={handleAddSpec}
                    className='inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold hover:bg-brand hover:text-brand-foreground transition cursor-pointer'
                  >
                    <FiPlus /> Add Spec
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
                      placeholder='Key (e.g. Volume)'
                      className='w-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
                    />
                    <input
                      type='text'
                      value={spec.value}
                      onChange={(e) =>
                        handleSpecChange(index, 'value', e.target.value)
                      }
                      placeholder='Value (e.g. 50ml)'
                      className='w-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30'
                    />
                    <button
                      type='button'
                      aria-label='Remove specification'
                      onClick={() => handleRemoveSpec(index)}
                      className='p-2 text-ink-muted hover:text-red-600 cursor-pointer'
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Product Media */}
            <div className='space-y-4'>
              <h2 className='font-display text-lg font-bold text-ink border-b border-line pb-2'>
                4. Product Photos
              </h2>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <label htmlFor='imageFile' className={labelClass}>
                    Upload Main Photo (ImgBB)
                  </label>
                  <label
                    htmlFor='imageFile'
                    className='mt-1.5 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-muted px-4 py-6 text-sm text-ink-muted hover:border-brand hover:text-brand transition cursor-pointer'
                  >
                    <FiUpload className='text-lg' />
                    <span>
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
                      placeholder='https://i.ibb.co/...'
                      className={`${inputClass} pl-10`}
                    />
                  </div>

                  <label htmlFor='galleryInput' className={`${labelClass} mt-3`}>
                    Gallery URLs (comma separated, optional)
                  </label>
                  <input
                    id='galleryInput'
                    type='text'
                    value={galleryInput}
                    onChange={(e) => setGalleryInput(e.target.value)}
                    placeholder='https://..., https://...'
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Feedback Alerts */}
            {errorMessage && (
              <p
                role='alert'
                className='rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700'
              >
                {errorMessage}
              </p>
            )}

            {successMessage && (
              <p
                role='status'
                className='rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2 font-medium'
              >
                <FiCheckCircle className='text-lg shrink-0' />
                {successMessage}
              </p>
            )}

            {/* Submit CTA */}
            <div className='pt-2'>
              <button
                type='submit'
                disabled={submitting}
                className='w-full rounded-full bg-brand hover:bg-brand-hover disabled:opacity-50 py-3.5 px-6 text-sm sm:text-base font-bold text-brand-foreground shadow-sm transition cursor-pointer'
              >
                {submitting ? 'Uploading Product...' : 'Publish Product'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </AdminCheck>
  );
}
