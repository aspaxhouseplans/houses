// Business details used across the site. Change them here.
export const SITE = {
  name: 'Aspax House Plans',
  url: 'https://aspaxhouseplans.com',
  whatsapp: '254702318589',
  whatsappDisplay: '+254 702 318 589',
  email: 'sales@aspaxhouseplans.com',
  address: 'Bihi Towers, Moi Avenue, Nairobi',
  hours: 'Monday to Friday, 8am to 5pm',
  social: {
    Facebook: 'https://web.facebook.com/AspaxConstructionCompany',
    Instagram: 'https://www.instagram.com/aspaxconstruction/',
    YouTube: 'https://www.youtube.com/@ASPAXCONSTRUCTION',
    Pinterest: 'https://www.pinterest.com/aspaxconstructioncompany/',
    X: 'https://x.com/Aspax2024',
  },
};

// These two are public by design. What each visitor may do is enforced by the database rules.
export const SUPABASE_URL = 'https://aerjhnqhwpgfpzppkwtm.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_RJThdQ0kjKLNTioJuyQPFA_RTGuurK5';

/** Building cost per square metre, from the guide "How Much Does It Cost to Build a House in Kenya?" */
export const BUILD_RATES = [
  { id: 'basic', label: 'Basic finish', low: 25000, high: 35000 },
  { id: 'standard', label: 'Standard finish', low: 35000, high: 45000 },
  { id: 'high', label: 'High-end finish', low: 50000, high: null },
];
export const RATES_SOURCE = '/how-much-does-it-cost-to-build-a-house-in-kenya/';

/** Common Kenyan plot sizes, in feet. */
export const PLOTS = [
  { id: '40x80', label: '40 × 80 ft', w: 40, d: 80 },
  { id: '50x100', label: '50 × 100 ft', w: 50, d: 100 },
  { id: '100x100', label: '100 × 100 ft', w: 100, d: 100 },
];

export const wa = (text: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
