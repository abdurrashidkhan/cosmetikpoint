import mongoose, { Schema, type Model } from 'mongoose';

// ============================================================================
// Interfaces
// ============================================================================

export type SiteThemeId =
  | 'rose-blossom'
  | 'luxury-gold'
  | 'botanical-mint'
  | 'midnight-plum'
  | 'custom';

export interface ISiteSettings {
  key: string;

  // Theme & Colors
  themeId: SiteThemeId;
  customColor: string;

  // Store & Contact (Used in TopBar, Footer, Metadata)
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;

  // Hero & Promo Banner (Used in HeroBanner & Cart)
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  promoTitle: string;
  promoCode: string;
  showFirstOrderBanner: boolean;

  // Delivery & Checkout (BDT)
  dhakaDeliveryFee: number;
  outsideDhakaFee: number;
  freeShippingMin: number;
  enableCod: boolean;
  enableSslcommerz: boolean;
  maintenanceMode: boolean;

  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ============================================================================
// Schema
// ============================================================================

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },

    // 1. Theme & Colors
    themeId: {
      type: String,
      enum: [
        'rose-blossom',
        'luxury-gold',
        'botanical-mint',
        'midnight-plum',
        'custom',
      ],
      default: 'rose-blossom',
    },
    customColor: { type: String, default: '#ec6c86', trim: true },

    // 2. Store & Contact
    storeName: { type: String, default: 'Cosmetik Point', trim: true },
    tagline: {
      type: String,
      default: 'Authentic Cosmetics & Skincare Shop in Bangladesh',
      trim: true,
    },
    supportEmail: {
      type: String,
      default: 'support@cosmetikpoint.com',
      trim: true,
    },
    supportPhone: {
      type: String,
      default: '+8801617-XXXXXX',
      trim: true,
    },

    // 3. Hero & Promo Banner
    heroBadge: {
      type: String,
      default: 'Cosmetik Point Bangladesh',
      trim: true,
    },
    heroTitle: {
      type: String,
      default: 'Your Beauty, Perfected.',
      trim: true,
    },
    heroSubtitle: {
      type: String,
      default:
        'From everyday skincare essentials to luxury matte lipsticks and gift sets — shop 100% authentic beauty products delivered fast across Bangladesh.',
      trim: true,
    },
    promoTitle: {
      type: String,
      default: 'Up to 25% Off First Order Discount',
      trim: true,
    },
    promoCode: { type: String, default: 'FIRST25', trim: true },
    showFirstOrderBanner: { type: Boolean, default: true },

    // 4. Delivery & Checkout
    dhakaDeliveryFee: { type: Number, default: 70, min: 0 },
    outsideDhakaFee: { type: Number, default: 130, min: 0 },
    freeShippingMin: { type: Number, default: 2000, min: 0 },
    enableCod: { type: Boolean, default: true },
    enableSslcommerz: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },

    updatedBy: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

const SiteSettings: Model<ISiteSettings> =
  (mongoose.models.SiteSettings as Model<ISiteSettings>) ||
  mongoose.model<ISiteSettings>('SiteSettings', siteSettingsSchema);

export default SiteSettings;
