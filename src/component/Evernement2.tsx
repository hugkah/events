import { Icon } from '@rneui/base';
import { Image } from 'expo-image';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { stylesApp } from '../style/style';


interface Evernement2Props {
    id: string | number;
    imageSource: any; // Can be { uri: string } or a number from require()
    title: string;
    location: string;
    event_date: string;
    navigation: {
        navigate: (screen: string, params?: any) => void;
    };
    liked: boolean;
    onLikeToggle: (id: string | number, liked: boolean) => void;
    isLive: boolean; // Ajout de la prop isLive
};

const Evernement2: React.FC<Evernement2Props> = ({ id, imageSource, title, location, event_date, navigation, liked, onLikeToggle, isLive }) => {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;
    const { t, i18n } = useTranslation();

    const handleLikePress = () => {
        onLikeToggle(id, liked);
    };

      const handleParticipate = () => {
        navigation.navigate('DetailsEvent', { eventId: id });
      };
    const handlePress = () => {
        navigation.navigate('DetailsEvent', { eventId: id });
    };

    const formatDate = (dateString: string): string => {
        if (!dateString) return t('evenement.dateNotSpecified');
        
        const parsedDate = dateString ? new Date(dateString) : null;
        if (!parsedDate) {
          return t('evenement.dateNotSpecified');
        }
        return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(parsedDate);
    };

    // Gestion des valeurs nulles ou undefined
    const safeTitle = title || t('evenement.noNameEvent');
    const safeLocation = location || t('evenement.addressNotAvailable');
    const formattedDate = formatDate(event_date);

    const adresseAbrege = safeLocation.length > 18 ? `${safeLocation.substring(0, 18)}...` : safeLocation;

    return (
        <TouchableOpacity 
            onPress={handlePress} 
            style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}
            activeOpacity={0.7}
        >
            <Image 
                source={imageSource} 
                style={styles.image}
                contentFit="cover"
                transition={300}
            />
            {isLive && (
                <View style={styles.liveBadge}>
                    <Text style={styles.liveBadgeText}>LIVE</Text>
                </View>
            )}
            <View style={styles.detailsContainer}>
                <Text style={[styles.date, { color: currentTheme.textColor }]}>{formattedDate}</Text>
                <Text style={[styles.nom, { color: currentTheme.textColor }]} numberOfLines={2}>
                    {safeTitle}
                </Text>
                <View style={styles.addressContainer}>
                    <Icon 
                        name="map-marker-radius" 
                        size={16} 
                        color="#555" 
                        type="material-community" 
                    />
                    <Text style={[styles.adresse, { color: currentTheme.textColor }]} numberOfLines={1}>
                        {adresseAbrege}
                    </Text>
                </View>
                <View style={styles.buttonsContainer}>
                    <TouchableOpacity 
                        style={[stylesApp.button, styles.participateButton]} 
                        onPress={handleParticipate}
                    >
                        <Text style={stylesApp.buttonText}>{t('evenement.participateButton')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        onPress={handleLikePress} 
                        style={[
                            styles.likeButton, 
                            liked && styles.likedButton
                        ]}
                    >
                        <Icon 
                            name={liked ? "heart" : "heart-o"} 
                            size={16} 
                            color={liked ? "white" : BootstrapColors.primary} 
                            type="font-awesome"  
                        />
                        <Text style={[styles.likeText, liked && styles.likedText]}>
                            {liked ? t('evenement.likedText') : t('evenement.likeText')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        borderColor: '#ccc',
        borderWidth: 1,
        width: '100%',
        marginTop: 10,
        backgroundColor: BootstrapColors.light,
        padding: 12,
        borderRadius: 15,
        marginRight: 10,
        flexDirection: 'row',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    image: {
        width: '40%',
        height: 120,
        borderRadius: 10,
        marginRight: 12,
    },
    detailsContainer: {
        flex: 1,
        justifyContent: 'space-between',
    },
    nom: {
        fontSize: 16,
        fontWeight: 'bold',
        marginVertical: 4,
    },
    date: {
        fontSize: 14,
        opacity: 0.8,
        marginBottom: 4,
    },
    addressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    adresse: {
        fontSize: 12,
        marginLeft: 4,
        opacity: 0.7,
    },
    buttonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 5,
    },
    participateButton: {
        backgroundColor: BootstrapColors.primary,
        width: 90,
        marginRight: 5,
        paddingVertical: 6,
    },
    likeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: BootstrapColors.primary,
        backgroundColor: 'transparent',
        minWidth: 75,
    },
    likedButton: {
        backgroundColor: BootstrapColors.primary,
        borderColor: BootstrapColors.primary,
    },
    disabledButton: {
        opacity: 0.6,
    },
    likeText: {
        marginLeft: 5,
        fontSize: 12,
        color: BootstrapColors.primary,
        fontWeight: '500',
    },
    likedText: {
        color: 'white',
    },
    liveBadge: {
        position: 'absolute',
        top: 10, // Ajuster la position si nécessaire
        right: 10, // Ajuster la position si nécessaire
        backgroundColor: BootstrapColors.danger,
        borderRadius: 5,
        paddingHorizontal: 6,
        paddingVertical: 3,
        zIndex: 1, // Pour s'assurer qu'il est au-dessus de l'image
    },
    liveBadgeText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    }
});

export default Evernement2;