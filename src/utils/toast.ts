import Toast from 'react-native-toast-message';

export const showToast = (type: 'success' | 'error' | 'info', text1: string, text2?: string) => {
  Toast.show({
    type: type,
    text1: text1,
    text2: text2,
    position: 'bottom',
    visibilityTime: 8000,
    autoHide: true,
    topOffset: 30,
    bottomOffset: 40,
  });
};
