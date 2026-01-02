import { BootstrapColors } from './couleur';
export const lightTheme = {
  BootstrapColors,
  backgroundColor: BootstrapColors.default,   // couleur de fond générale
  textColor: BootstrapColors.black,           // couleur du texte principal
  headerColor: BootstrapColors.info,          // couleur de l’en-tête
  headerTextColor: BootstrapColors.black,     // texte de l’en-tête
  bottomTabColor: BootstrapColors.light,      // fond du menu du bas
  bottomTabIconColor: BootstrapColors.secondary,  // icônes inactives
  bottomTabIconActiveColor: BootstrapColors.primary,
  cardBackground: BootstrapColors.light,
  borderColor: BootstrapColors.default,
  disabledColor: '#D3D3D3', // Light gray for disabled state
}

export const darkTheme = {
  BootstrapColors,
  backgroundColor: '#212529', // Using a custom dark gray
  textColor: BootstrapColors.light,
  headerColor: '#343a40', // Using a custom dark gray
  headerTextColor: BootstrapColors.light,
  bottomTabColor: '#343a40', // Using a custom dark gray
  bottomTabIconColor: BootstrapColors.secondary,
  bottomTabIconActiveColor: BootstrapColors.light,
  cardBackground: '#343a40', // Darker gray for card background
  borderColor: '#495057', // Slightly lighter gray for border
  disabledColor: '#5A5A5A', // Darker gray for disabled state
};
