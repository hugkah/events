import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Asset } from "expo-asset";
import { BlurView } from 'expo-blur';
import * as FileSystem from "expo-file-system/legacy";
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  Modal,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LeafletView } from 'react-native-leaflet-view';

const { width, height } = Dimensions.get('window');

interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  icon: string;
  rating?: number;
  distance?: string;
  latitude?: number;
  longitude?: number;
  isCategory?: boolean;
}

interface MapPickerProps {
  visible: boolean;
  onClose: () => void;
  onLocationSelected: (latitude: number, longitude: number, address?: string) => void;
  initialSearchQuery?: string;
}

const DEFAULT_LOCATION = {
  latitude: 6.4485,
  longitude: 2.3557,
};

const MapPicker: React.FC<MapPickerProps> = ({
  visible,
  onClose,
  onLocationSelected,
  initialSearchQuery = '',
}) => {
  const [webViewContent, setWebViewContent] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  
  const [searchResults] = useState<SearchResult[]>([
    {
      id: '1',
      title: 'Capturant',
      category: 'Catégorie',
      icon: 'location-on',
      isCategory: true,
    },
    {
      id: '2',
      title: 'Restaurants',
      subtitle: 'À proximité',
      category: 'Restaurants',
      icon: 'restaurant',
      rating: 4.5,
      distance: '1.2 km',
      latitude: 6.4485,
      longitude: 2.3557,
    },
    {
      id: '3',
      title: 'Hôtels',
      subtitle: 'Hébergements disponibles',
      category: 'Hôtels',
      icon: 'hotel',
      rating: 4.2,
      distance: '0.8 km',
      latitude: 6.4490,
      longitude: 2.3560,
    },
    {
      id: '4',
      title: 'Pharmacie Zoca',
      category: 'Pharmacie',
      icon: 'local-pharmacy',
      isCategory: true,
    },
    {
      id: '5',
      title: 'Restau',
      subtitle: 'Cuisine locale',
      category: 'Restaurant',
      icon: 'restaurant',
      rating: 4.0,
      distance: '0.5 km',
      latitude: 6.4470,
      longitude: 2.3540,
    },
    {
      id: '6',
      title: 'Ca',
      subtitle: 'Centre commercial',
      category: 'Shopping',
      icon: 'shopping-cart',
      rating: 4.3,
      distance: '2.1 km',
      latitude: 6.4500,
      longitude: 2.3570,
    },
    {
      id: '7',
      title: 'Carrefour Aïtchédii',
      category: 'Supermarché',
      icon: 'store',
      isCategory: true,
    },
    {
      id: '8',
      title: 'Abomey Calavi',
      subtitle: 'Centre-ville',
      category: 'Quartier',
      icon: 'location-city',
      rating: 4.7,
      latitude: 6.4485,
      longitude: 2.3557,
    },
    {
      id: '9',
      title: 'Appuyez pour améliorer',
      category: 'Suggestion',
      icon: 'thumb-up',
      isCategory: true,
    },
    {
      id: '10',
      title: 'Holly LAND PARC CALAVI',
      subtitle: 'Parc de loisirs',
      category: 'Parc',
      icon: 'park',
      rating: 4.8,
      distance: '3.5 km',
      latitude: 6.4520,
      longitude: 2.3580,
    },
    {
      id: '11',
      title: 'Pharmacie Sos',
      subtitle: 'Urgences',
      category: 'Pharmacie',
      icon: 'local-pharmacy',
      rating: 4.6,
      distance: '1.8 km',
      latitude: 6.4475,
      longitude: 2.3565,
    },
    {
      id: '12',
      title: 'EtG service',
      category: 'Service',
      icon: 'build',
      isCategory: true,
    },
    {
      id: '13',
      title: 'Pharmacie Sos',
      subtitle: '24h/24',
      category: 'Pharmacie',
      icon: 'local-pharmacy',
      rating: 4.4,
      distance: '2.3 km',
      latitude: 6.4460,
      longitude: 2.3530,
    },
    {
      id: '14',
      title: 'Google Maps',
      category: 'Application',
      icon: 'map',
      isCategory: true,
    },
    {
      id: '15',
      title: 'Alpomey Calavi',
      subtitle: 'Quartier résidentiel',
      category: 'Quartier',
      icon: 'location-city',
      rating: 4.2,
      latitude: 6.4495,
      longitude: 2.3575,
    },
    {
      id: '16',
      title: 'Abomey Calavi',
      subtitle: 'Université',
      category: 'Éducation',
      icon: 'school',
      rating: 4.5,
      distance: '0.9 km',
      latitude: 6.4478,
      longitude: 2.3548,
    },
  ]);

  const [filteredResults, setFilteredResults] = useState<SearchResult[]>(searchResults);
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const searchInputRef = useRef<TextInput>(null);
  const resultsListRef = useRef<FlatList>(null);

  // Charger le HTML de Leaflet
  useEffect(() => {
    let isMounted = true;

    const loadHtml = async () => {
      try {
        const path = require("../../assets/leaflet.html");
        const asset = Asset.fromModule(path);
        await asset.downloadAsync();
        const htmlContent = await FileSystem.readAsStringAsync(asset.localUri!);

        if (isMounted) {
          setWebViewContent(htmlContent);
        }
      } catch (error) {
        Alert.alert('Erreur lors du chargement du HTML', JSON.stringify(error));
        console.error('Erreur lors du chargement du HTML:', error);
      }
    };

    loadHtml();

    return () => {
      isMounted = false;
    };
  }, []);

  // Initialisation quand le modal s'ouvre
  useEffect(() => {
    if (visible) {
      const setupLocation = async () => {
        setLoading(true);
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            console.warn('Permission de localisation refusée');
            return;
          }

          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          
          const { latitude, longitude } = location.coords;
          setUserLocation({ latitude, longitude });

          // Si une recherche initiale est fournie, géocoder
          if (initialSearchQuery) {
            try {
              const geocodedLocations = await Location.geocodeAsync(initialSearchQuery);
              if (geocodedLocations.length > 0) {
                const { latitude: geocodeLat, longitude: geocodeLng } = geocodedLocations[0];
                setSelectedLocation({ latitude: geocodeLat, longitude: geocodeLng });
                
                const addresses = await Location.reverseGeocodeAsync({
                  latitude: geocodeLat,
                  longitude: geocodeLng,
                });
                if (addresses.length > 0) {
                  const addr = addresses[0];
                  setSelectedAddress(
                    `${addr.street || ''} ${addr.name || ''}, ${addr.city || ''}`
                  );
                }
              }
            } catch (error) {
              console.error('Geocoding error:', error);
            }
          }
        } catch (error) {
          console.error('Error getting location:', error);
        } finally {
          setLoading(false);
        }
      };

      setupLocation();
    } else {
      // Réinitialiser les états quand le modal ferme
      setSearchQuery('');
      setSelectedLocation(null);
      setSelectedAddress('');
      setSelectedResult(null);
      setIsSearching(false);
      setMapReady(false);
    }
  }, [visible, initialSearchQuery]);

  // Filtrer les résultats de recherche
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredResults(searchResults);
      setSelectedResult(null);
    } else {
      const filtered = searchResults.filter(item =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredResults(filtered);
    }
  }, [searchQuery, searchResults]);

  const focusSearch = () => {
    setIsSearching(true);
    searchInputRef.current?.focus();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const blurSearch = () => {
    setIsSearching(false);
    Keyboard.dismiss();
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSelectedResult(null);
    searchInputRef.current?.focus();
  };

  const handleResultSelect = useCallback(async (item: SearchResult) => {
    if (item.isCategory) return;
    
    setSelectedResult(item);
    setSearchQuery(item.title);
    
    if (item.latitude && item.longitude) {
      const location = { latitude: item.latitude, longitude: item.longitude };
      setSelectedLocation(location);
      
      // Try to reverse geocode for address
      try {
        const addresses = await Location.reverseGeocodeAsync({
          latitude: item.latitude,
          longitude: item.longitude,
        });
        if (addresses.length > 0) {
          const addr = addresses[0];
          setSelectedAddress(
            `${addr.street || ''} ${addr.name || ''}, ${addr.city || ''}`
          );
        }
      } catch (error) {
        console.error('Reverse geocoding error:', error);
      }
      
      // Scroll to top of results
      resultsListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }, []);

  const handleMapClick = useCallback(async (event: any) => {
    const { lat, lng } = event;
    const location = { latitude: lat, longitude: lng };
    setSelectedLocation(location);
    
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });
      
      if (addresses.length > 0) {
        const addr = addresses[0];
        const addressParts = [
          addr.street,
          addr.name,
          addr.city,
          addr.region,
          addr.country
        ].filter(Boolean);
        setSelectedAddress(addressParts.join(', '));
      } else {
        setSelectedAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      setSelectedAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    }
  }, []);

  const handleConfirmLocation = () => {
    if (selectedLocation) {
      onLocationSelected(selectedLocation.latitude, selectedLocation.longitude, selectedAddress || undefined);
    }
    onClose();
  };

  const handleClose = () => {
    setSearchQuery('');
    setSelectedLocation(null);
    setSelectedAddress('');
    setSelectedResult(null);
    setIsSearching(false);
    onClose();
  };

  const centerOnUserLocation = useCallback(async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        return;
      }
      
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      const { latitude, longitude } = location.coords;
      setUserLocation({ latitude, longitude });
      
      // Vous pouvez ici envoyer un message à la WebView pour centrer la carte
      if (leafletRef.current) {
        // Cette fonction dépend de l'implémentation de votre WebView
        // Vous devrez peut-être utiliser injectJavaScript
      }
    } catch (error) {
      console.error('Error getting location:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const renderSearchResult = ({ item }: { item: SearchResult }) => {
    if (item.isCategory) {
      return (
        <View style={styles.categoryHeader}>
          <View style={styles.categoryIconContainer}>
            <MaterialIcons name={item.icon as any} size={20} color="#666" />
          </View>
          <Text style={styles.categoryTitle}>{item.title}</Text>
          <View style={styles.categoryDivider} />
        </View>
      );
    }

    const isSelected = selectedResult?.id === item.id;
    
    return (
      <TouchableOpacity 
        style={[styles.resultItem, isSelected && styles.selectedResultItem]} 
        onPress={() => handleResultSelect(item)}
        activeOpacity={0.7}
      >
        <View style={[
          styles.resultIconContainer,
          isSelected && styles.selectedResultIconContainer
        ]}>
          <MaterialIcons 
            name={item.icon as any} 
            size={24} 
            color={isSelected ? '#fff' : '#007AFF'} 
          />
        </View>
        
        <View style={styles.resultContent}>
          <View style={styles.resultHeader}>
            <Text style={[
              styles.resultTitle,
              isSelected && styles.selectedResultTitle
            ]} numberOfLines={1}>
              {item.title}
            </Text>
            {item.rating && (
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={14} color="#FF9500" />
                <Text style={styles.ratingText}>{item.rating}</Text>
              </View>
            )}
          </View>
          
          {item.subtitle && (
            <Text style={[
              styles.resultSubtitle,
              isSelected && styles.selectedResultSubtitle
            ]} numberOfLines={1}>
              {item.subtitle}
            </Text>
          )}
          
          <View style={styles.resultFooter}>
            <View style={[
              styles.categoryTag,
              isSelected && styles.selectedCategoryTag
            ]}>
              <Text style={[
                styles.categoryTagText,
                isSelected && styles.selectedCategoryTagText
              ]}>
                {item.category}
              </Text>
            </View>
            
            {item.distance && (
              <View style={styles.distanceContainer}>
                <Ionicons name="location-outline" size={12} color="#666" />
                <Text style={styles.distanceText}>{item.distance}</Text>
              </View>
            )}
          </View>
        </View>
        
        <TouchableOpacity style={styles.moreButton}>
          <Ionicons 
            name="chevron-forward" 
            size={20} 
            color={isSelected ? '#fff' : '#999'} 
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        
        {/* Header with Search */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Rechercher un lieu"
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={focusSearch}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity style={styles.filterButton}>
            <MaterialIcons name="tune" size={24} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {/* Carte Leaflet */}
        <View style={styles.mapContainer}>
          {webViewContent ? (
            <LeafletView
              source={{ html: webViewContent }}
              mapCenterPosition={{
                lat: selectedLocation?.latitude || userLocation?.latitude || DEFAULT_LOCATION.latitude,
                lng: selectedLocation?.longitude || userLocation?.longitude || DEFAULT_LOCATION.longitude,
              }}
              onMapClicked={handleMapClick}
              zoom={14}
              loadingIndicator={() => <ActivityIndicator size="large" color="#007AFF" />}
              onLoadEnd={() => setMapReady(true)}
              // Ajouter un marqueur si un emplacement est sélectionné
              markers={selectedLocation ? [{
                id: 'selected',
                position: {
                  lat: selectedLocation.latitude,
                  lng: selectedLocation.longitude,
                },
                icon: '📍',
                size: [32, 32],
              }] : userLocation ? [{
                id: 'user',
                position: {
                  lat: userLocation.latitude,
                  lng: userLocation.longitude,
                },
                icon: '📍',
                size: [32, 32],
                color: '#007AFF',
              }] : []}
            />
          ) : (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Chargement de la carte...</Text>
            </View>
          )}
        </View>

        {/* Search Results Panel */}
        {isSearching && (
          <Animated.View 
            style={[
              styles.resultsPanel,
              {
                opacity: fadeAnim,
                transform: [{
                  translateY: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                }],
              },
            ]}
          >
            <BlurView intensity={90} tint="light" style={StyleSheet.absoluteFill} />
            
            <View style={styles.resultsPanelHeader}>
              <Text style={styles.resultsPanelTitle}>
                {searchQuery.length > 0 
                  ? `${filteredResults.filter(r => !r.isCategory).length} résultat${filteredResults.filter(r => !r.isCategory).length !== 1 ? 's' : ''}`
                  : 'Suggestions'
                }
              </Text>
              <TouchableOpacity onPress={blurSearch} style={styles.closePanelButton}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <FlatList
              ref={resultsListRef}
              data={filteredResults}
              renderItem={renderSearchResult}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                searchQuery.length > 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="search-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyStateTitle}>Aucun résultat trouvé</Text>
                    <Text style={styles.emptyStateText}>
                      Essayez avec d'autres mots-clés
                    </Text>
                  </View>
                ) : null
              }
            />
          </Animated.View>
        )}

        {/* Map Controls */}
        <View style={styles.mapControls}>
          <TouchableOpacity 
            style={styles.mapControlButton}
            onPress={centerOnUserLocation}
            disabled={loading}
          >
            <Ionicons 
              name="navigate" 
              size={22} 
              color={loading ? '#ccc' : '#007AFF'} 
            />
          </TouchableOpacity>
        </View>

        {/* Selected Location Info */}
        {selectedLocation && (
          <Animated.View style={styles.locationInfoContainer}>
            <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
            <View style={styles.locationInfoContent}>
              <View style={styles.locationInfoText}>
                <Text style={styles.locationInfoTitle} numberOfLines={1}>
                  {selectedAddress || 'Emplacement sélectionné'}
                </Text>
                <Text style={styles.locationInfoCoordinates}>
                  {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={handleConfirmLocation}
              >
                <Text style={styles.confirmButtonText}>Confirmer</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* Loading Overlay */}
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Chargement...</Text>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    height: '100%',
  },
  clearButton: {
    padding: 4,
  },
  filterButton: {
    padding: 8,
    marginLeft: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  resultsPanel: {
    position: 'absolute',
    top: 120,
    left: 16,
    right: 16,
    maxHeight: height * 0.6,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 999,
  },
  resultsPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  resultsPanelTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  closePanelButton: {
    padding: 4,
  },
  listContent: {
    paddingBottom: 20,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  categoryIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  categoryTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  categoryDivider: {
    flex: 1,
    height: 1,
    backgroundColor: '#eee',
    marginLeft: 12,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  selectedResultItem: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  resultIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E8F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  selectedResultIconContainer: {
    backgroundColor: '#007AFF',
  },
  resultContent: {
    flex: 1,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
    marginRight: 8,
  },
  selectedResultTitle: {
    color: '#007AFF',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9500',
    marginLeft: 4,
  },
  resultSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  selectedResultSubtitle: {
    color: '#007AFF',
  },
  resultFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryTag: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  selectedCategoryTag: {
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
  },
  categoryTagText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  selectedCategoryTagText: {
    color: '#007AFF',
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distanceText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  moreButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    bottom: 120,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  mapControlButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  locationInfoContainer: {
    position: 'absolute',
    bottom: 30,
    left: 16,
    right: 16,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  locationInfoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  locationInfoText: {
    flex: 1,
    marginRight: 12,
  },
  locationInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  locationInfoCoordinates: {
    fontSize: 14,
    color: '#666',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
  },
});

export default MapPicker;