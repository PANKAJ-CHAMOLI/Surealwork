'use strict';

const STORAGE_KEY = 'realizm_studio_data';

const DEFAULT_DATA = {
  heroImages: [
    { id: 'hi_1', url: 'https://images.unsplash.com/photo-1616091093714-c64882e9ab55?q=80&w=600&auto=format&fit=crop' },
    { id: 'hi_2', url: 'https://images.unsplash.com/photo-1549490349-8643362247b5?q=80&w=600&auto=format&fit=crop' },
    { id: 'hi_3', url: 'https://images.unsplash.com/photo-1574169208507-84376144848b?q=80&w=600&auto=format&fit=crop' },
    { id: 'hi_4', url: 'https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?q=80&w=600&auto=format&fit=crop' }
  ],
  ugcVideos: [
    { id: 'ugc_1', youtubeId: 'PkZNo7MFNFg', title: 'UGC - Fashion Reel', subtext: 'Kling 3.0 + ElevenLabs' },
    { id: 'ugc_2', youtubeId: 'tgbNymZ7vqY', title: 'UGC - Lifestyle Drop', subtext: 'Midjourney + Kling' },
    { id: 'ugc_3', youtubeId: '3tmd-ClpJxA', title: 'UGC - Product Review', subtext: 'Stable Video Diffusion' },
    { id: 'ugc_4', youtubeId: 'dQw4w9WgXcQ', title: 'UGC - Brand Story', subtext: 'Runway Gen-2' }
  ],
  channels: [
    {
      id: 'ch_1',
      name: 'Brand Films',
      videos: [
        { id: 'vid_1', youtubeId: 'LXb3EKWsInQ', title: 'BRAND - Deano Jeans', subtext: 'Kling 3.0 + Nano Banana Pro + ElevenLabs' },
        { id: 'vid_2', youtubeId: 'ScMzIvxBSi4', title: 'BRAND - Ozea Jewellery', subtext: 'Runway Gen-2 + Midjourney v6 + Suno AI' },
        { id: 'vid_3', youtubeId: 'ysz5S6PUM-U', title: 'Ranger Drink', subtext: 'Stable Video Diffusion + ElevenLabs' }
      ]
    },
    {
      id: 'ch_2',
      name: 'Commercials',
      videos: [
        { id: 'vid_4', youtubeId: 'kXYiU_JCYtU', title: 'Luxury Brand Campaign', subtext: 'Kling 3.0 + ElevenLabs' },
        { id: 'vid_5', youtubeId: 'hT_nvWreIhg', title: 'Fashion Forward', subtext: 'Midjourney + Pika Labs' }
      ]
    },
    {
      id: 'ch_3',
      name: 'Cinematic Reels',
      videos: [
        { id: 'vid_6', youtubeId: 'XqZsoesa55w', title: 'Aerial Cinematic Vol.1', subtext: 'Luma Dream Machine' },
        { id: 'vid_7', youtubeId: 'UwxatzcYf9Q', title: 'Visual Poetry', subtext: 'Kling 3.0 + Suno AI' }
      ]
    }
  ],
  pricing: {
    visible: true,
    plans: [
      {
        id: 'plan_1',
        name: 'Starter',
        price: '$999',
        period: '/ project',
        tag: '',
        features: [
          '3 AI-Generated Videos',
          'Brand Kit Included',
          '2 Revisions',
          'HD Delivery (1080p)',
          '7-Day Turnaround'
        ],
        popular: false,
        cta: 'Get Started'
      },
      {
        id: 'plan_2',
        name: 'Studio',
        price: '$2,499',
        period: '/ project',
        tag: 'Most Popular',
        features: [
          '10 AI-Generated Videos',
          'Full Brand Identity',
          '5 Revisions',
          '4K Ultra Delivery',
          'Priority Support',
          '3-Day Turnaround'
        ],
        popular: true,
        cta: 'Start Creating'
      },
      {
        id: 'plan_3',
        name: 'Enterprise',
        price: 'Custom',
        period: '',
        tag: '',
        features: [
          'Unlimited Videos',
          'Dedicated Creative Team',
          'Unlimited Revisions',
          'Custom AI Pipeline',
          'SLA Guarantee',
          '24/7 White-glove Support'
        ],
        popular: false,
        cta: 'Contact Us'
      }
    ]
  },
  contact: {
    email: 'hello@realizm.ai',
    whatsapp: '+91 98765 43210',
    socials: [
      { id: 'soc_1', platform: 'Instagram', url: 'https://instagram.com/', icon: 'instagram' },
      { id: 'soc_2', platform: 'YouTube', url: 'https://youtube.com/', icon: 'youtube' },
      { id: 'soc_3', platform: 'LinkedIn', url: 'https://linkedin.com/', icon: 'linkedin' },
      { id: 'soc_4', platform: 'Twitter / X', url: 'https://x.com/', icon: 'twitter' }
    ]
  },
  settings: {
    adminPassword: 'admin123'
  }
};

function getData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Failed to save data', e);
    return false;
  }
}

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function extractYoutubeId(input) {
  if (!input) return null;
  input = input.trim();
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /embed\/([a-zA-Z0-9_-]{11})/,
    /shorts\/([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  for (const p of patterns) {
    const m = input.match(p);
    if (m) return m[1];
  }
  return null;
}

function getYoutubeThumbnail(videoId) {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
