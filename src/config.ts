// Business details used across the site. Change them here.
export const SITE = {
  /** Paste the code from Google Search Console here (Settings > Ownership > HTML tag), only the part inside content="". */
  googleVerification: '67BpL0Rnp5MgMj9YM5AYEwaHvyZZUzvygM8EZNitFzY',
  /** Kiti visitor statistics (kiti.co.ke). Leave empty to switch it off. */
  kiti: 'k64d78ae47d1b',
  name: 'Aspax House Plans',
  url: 'https://www.aspaxhouseplans.com',
  whatsapp: '254793845795',
  whatsappDisplay: '+254 793 845 795',
  /** People shown when someone taps a WhatsApp button. */
  team: [
    { name: 'Aspax House Plans', role: 'Orders and printing', wa: '254799482906' },
    { name: 'Engineer Sam', role: 'House plans and changes', wa: '254793845744' },
    { name: 'Engineer Vanuel', role: 'House plans and changes', wa: '254793845795' },
  ],
  email: 'sales@aspaxhouseplans.com',
  address: 'Room 306, 3rd Floor, Pioneer House, Tom Mboya Street, Nairobi',
  /** Google Maps: the link people open, and the map shown on the site. */
  mapLink: 'https://maps.app.goo.gl/Viqo9MWK44sdAXwh6',
  mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.8194129759695!2d36.8229641!3d-1.2821320000000003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x182f11e5d0639f43%3A0x7b7e5299ed632de2!2sAspax%20House%20Plans%20kenya!5e0!3m2!1sen!2ske!4v1798581522233!5m2!1sen!2ske',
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
/** KSh per m², from rates published in 2026. The cost guides use the same figures, so change both together. */
export const BUILD_RATES = [
  { id: 'basic', label: 'Basic finish', low: 40000, high: 48000 },
  { id: 'standard', label: 'Standard finish', low: 48000, high: 60000 },
  { id: 'high', label: 'High-end finish', low: 65000, high: 95000 },
];
export const RATES_SOURCE = '/how-much-does-it-cost-to-build-a-house-in-kenya/';

/** Used until the current figures load from the database, where the admin page keeps them. In Kenya shillings. */
export const PRINT_DEFAULTS = { sheet: 150, cbd: 0, country: 500 };
export const PRINT_PAGE = '/blueprint-printing-services-in-kenya/';

/** Common Kenyan plot sizes, in feet. */
export const PLOTS = [
  { id: '40x80', label: '40 × 80 ft', w: 40, d: 80 },
  { id: '50x100', label: '50 × 100 ft', w: 50, d: 100 },
  { id: '100x100', label: '100 × 100 ft', w: 100, d: 100 },
];

export const wa = (text: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
