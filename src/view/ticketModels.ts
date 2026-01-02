// ticketModels.ts - Définition des modèles de tickets

export type TicketModelType = 
  | 'classic' 
  | 'modern' 
  | 'elegant' 
  | 'minimal' 
  | 'gradient' 
  | 'neon' 
  | 'vintage' 
  | 'corporate';

export interface TicketModel {
  id: TicketModelType;
  name: string;
  description: string;
  thumbnail: string;
  colors: {
    vip: {
      primary: string;
      secondary: string;
      gradient: readonly [string, string, ...string[]];
      text: string;
      accent: string;
    };
    standard: {
      primary: string;
      secondary: string;
      gradient: readonly [string, string, ...string[]];
      text: string;
      accent: string;
    };
  };
  features: string[];
}

export const ticketModels: TicketModel[] = [
  {
    id: 'classic',
    name: 'ticketModels.classic.name',
    description: 'ticketModels.classic.description',
    thumbnail: '🎫',
    colors: {
      vip: {
        primary: '#8B4513',
        secondary: '#DAA520',
        gradient: ['#FFD700', '#FFA500'],
        text: '#FFFFFF',
        accent: '#FFD700'
      },
      standard: {
        primary: '#2C3E50',
        secondary: '#3498DB',
        gradient: ['#4682B4', '#6A5ACD'],
        text: '#FFFFFF',
        accent: '#4682B4'
      }
    },
    features: ['ticketModels.classic.features.0', 'ticketModels.classic.features.1', 'ticketModels.classic.features.2']
  },
  {
    id: 'modern',
    name: 'ticketModels.modern.name',
    description: 'ticketModels.modern.description',
    thumbnail: '✨',
    colors: {
      vip: {
        primary: '#FF6B6B',
        secondary: '#FFA07A',
        gradient: ['#FF6B6B', '#FF8E53', '#FFA07A'],
        text: '#FFFFFF',
        accent: '#FF6B6B'
      },
      standard: {
        primary: '#4ECDC4',
        secondary: '#45B7D1',
        gradient: ['#4ECDC4', '#44A08D', '#45B7D1'],
        text: '#FFFFFF',
        accent: '#4ECDC4'
      }
    },
    features: ['ticketModels.modern.features.0', 'ticketModels.modern.features.1', 'ticketModels.modern.features.2']
  },
  {
    id: 'elegant',
    name: 'ticketModels.elegant.name',
    description: 'ticketModels.elegant.description',
    thumbnail: '👑',
    colors: {
      vip: {
        primary: '#2C003E',
        secondary: '#8E44AD',
        gradient: ['#8E44AD', '#9B59B6', '#C39BD3'],
        text: '#FFFFFF',
        accent: '#D4AF37'
      },
      standard: {
        primary: '#1A1A2E',
        secondary: '#16213E',
        gradient: ['#0F3460', '#16213E', '#1A1A2E'],
        text: '#FFFFFF',
        accent: '#E94560'
      }
    },
    features: ['ticketModels.elegant.features.0', 'ticketModels.elegant.features.1', 'ticketModels.elegant.features.2']
  },
  {
    id: 'minimal',
    name: 'ticketModels.minimal.name',
    description: 'ticketModels.minimal.description',
    thumbnail: '⚪',
    colors: {
      vip: {
        primary: '#000000',
        secondary: '#333333',
        gradient: ['#FFFFFF', '#F5F5F5'],
        text: '#000000',
        accent: '#FFD700'
      },
      standard: {
        primary: '#000000',
        secondary: '#666666',
        gradient: ['#FFFFFF', '#EEEEEE'],
        text: '#000000',
        accent: '#000000'
      }
    },
    features: ['ticketModels.minimal.features.0', 'ticketModels.minimal.features.1', 'ticketModels.minimal.features.2']
  },
  {
    id: 'gradient',
    name: 'ticketModels.gradient.name',
    description: 'ticketModels.gradient.description',
    thumbnail: '🌈',
    colors: {
      vip: {
        primary: '#F953C6',
        secondary: '#B91D73',
        gradient: ['#F953C6', '#BD3F8C', '#B91D73'],
        text: '#FFFFFF',
        accent: '#F953C6'
      },
      standard: {
        primary: '#667EEA',
        secondary: '#764BA2',
        gradient: ['#667EEA', '#6B7FD7', '#764BA2'],
        text: '#FFFFFF',
        accent: '#667EEA'
      }
    },
    features: ['ticketModels.gradient.features.0', 'ticketModels.gradient.features.1', 'ticketModels.gradient.features.2']
  },
  {
    id: 'neon',
    name: 'ticketModels.neon.name',
    description: 'ticketModels.neon.description',
    thumbnail: '⚡',
    colors: {
      vip: {
        primary: '#0A0E27',
        secondary: '#FF00FF',
        gradient: ['#0A0E27', '#1A1F3A'],
        text: '#00FFFF',
        accent: '#FF00FF'
      },
      standard: {
        primary: '#0A0E27',
        secondary: '#00FFFF',
        gradient: ['#0A0E27', '#1A1F3A'],
        text: '#00FF00',
        accent: '#00FFFF'
      }
    },
    features: ['ticketModels.neon.features.0', 'ticketModels.neon.features.1', 'ticketModels.neon.features.2']
  },
  {
    id: 'vintage',
    name: 'ticketModels.vintage.name',
    description: 'ticketModels.vintage.description',
    thumbnail: '📻',
    colors: {
      vip: {
        primary: '#8B4513',
        secondary: '#D2691E',
        gradient: ['#F4E4C1', '#E8D5B7', '#DCC6A8'],
        text: '#5D4E37',
        accent: '#CD853F'
      },
      standard: {
        primary: '#556B2F',
        secondary: '#6B8E23',
        gradient: ['#F5DEB3', '#E8D5B5', '#DBC5A4'],
        text: '#3E5E28',
        accent: '#8B7355'
      }
    },
    features: ['ticketModels.vintage.features.0', 'ticketModels.vintage.features.1', 'ticketModels.vintage.features.2']
  },
  {
    id: 'corporate',
    name: 'ticketModels.corporate.name',
    description: 'ticketModels.corporate.description',
    thumbnail: '💼',
    colors: {
      vip: {
        primary: '#1E3A8A',
        secondary: '#3B82F6',
        gradient: ['#1E3A8A', '#2563EB', '#3B82F6'],
        text: '#FFFFFF',
        accent: '#FBBF24'
      },
      standard: {
        primary: '#1F2937',
        secondary: '#4B5563',
        gradient: ['#1F2937', '#374151', '#4B5563'],
        text: '#FFFFFF',
        accent: '#6B7280'
      }
    },
    features: ['ticketModels.corporate.features.0', 'ticketModels.corporate.features.1', 'ticketModels.corporate.features.2']
  }
];

// Fonction pour obtenir un modèle par son ID
export const getTicketModel = (modelId: TicketModelType): TicketModel | undefined => {
  return ticketModels.find(model => model.id === modelId);
};

// Fonction pour obtenir les couleurs d'un modèle selon le type de ticket
export const getModelColors = (modelId: TicketModelType, isVIP: boolean) => {
  const model = getTicketModel(modelId);
  if (!model) return null;
  return isVIP ? model.colors.vip : model.colors.standard;
};

// Parses a date string, trying a few common formats.
export const parseLocalizedDate = (dateString: string, lang: string): Date | null => {
  if (!dateString) return null;

  // Month name mappings for different languages
  const monthNames: { [key: string]: { [key: string]: number } } = {
    fr: {
      'janvier': 0, 'février': 1, 'mars': 2, 'avril': 3, 'mai': 4, 'juin': 5,
      'juillet': 6, 'août': 7, 'septembre': 8, 'octobre': 9, 'novembre': 10, 'décembre': 11
    },
    en: {
      'january': 0, 'february': 1, 'march': 2, 'april': 3, 'may': 4, 'june': 5,
      'july': 6, 'august': 7, 'september': 8, 'october': 9, 'november': 10, 'december': 11
    }
  };

  // 1. Try to handle "DD month YYYY" format (e.g., "31 décembre 2025")
  const currentMonthNames = monthNames[lang];
  if (currentMonthNames) {
    const parts = dateString.split(' ').filter(part => part !== ''); // Filter empty strings for robustness
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = currentMonthNames[parts[1].toLowerCase()];
      const year = parseInt(parts[2], 10);

      if (!isNaN(day) && month !== undefined && !isNaN(year)) {
        const date = new Date(year, month, day);
        // Validate if the parsed date matches the input (e.g., avoid 31st of Feb becoming March 2)
        if (date.getDate() === day && date.getMonth() === month && date.getFullYear() === year) {
          return date;
        }
      }
    }
  }

  // 2. Try standard ISO format first (YYYY-MM-DD, YYYY-MM-DDTHH:mm:ss.sssZ)
  let date = new Date(dateString);
  if (!isNaN(date.getTime())) {
    return date;
  }

  // 3. Try to handle DD/MM/YYYY format, common in 'fr'
  if (lang === 'fr') {
    const parts = dateString.split('/');
    if (parts.length === 3) {
      // new Date(year, monthIndex, day)
      date = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  // 4. Try to handle MM/DD/YYYY format, common in 'en'
  if (lang === 'en') {
    const parts = dateString.split('/');
    if (parts.length === 3) {
      // new Date(year, monthIndex, day)
      date = new Date(parseInt(parts[2], 10), parseInt(parts[0], 10) - 1, parseInt(parts[1], 10));
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  // 5. Try to handle YYYY-MM-DD format
  const isoParts = dateString.split('-');
  if (isoParts.length === 3) {
    date = new Date(parseInt(isoParts[0], 10), parseInt(isoParts[1], 10) - 1, parseInt(isoParts[2], 10));
    if (!isNaN(date.getTime())) {
      return date;
    }
  }

  // Fallback for other simple formats, e.g., "Month Day, Year"
  // This is less reliable but can be a good last resort.
  date = new Date(dateString);
  if (!isNaN(date.getTime())) {
    return date;
  }

  console.warn(`Could not parse date: "${dateString}" with lang: "${lang}"`);
  return null;
};