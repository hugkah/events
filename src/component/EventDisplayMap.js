// EventDisplayMap.js
import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import MapView, { Marker, UrlTile, Callout } from 'react-native-maps';

const { width } = Dimensions.get('window');

const EventDisplayMap = ({ eventLocations = [], userLocation = null, height = 300 }) => {
  // A default region to show if no locations are provided
  const initialRegion = {
    latitude: userLocation?.latitude || (eventLocations[0]?.latitude) || 4.05,
    longitude: userLocation?.longitude || (eventLocations[0]?.longitude) || 9.7833,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  return (
    <View style={[styles.container, { height }]}>
                <MapView
                  style={styles.map}
                  initialRegion={initialRegion}
                  showsUserLocation={true} // Use built-in user location dot if userLocation prop is not provided
                  clustering={true} // Enable marker clustering
                  clusterColor="#5E8B7E" // A distinct color for clusters (e.g., green/teal)
                >        <UrlTile
          urlTemplate="https://a.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
          zIndex={-1} // Ensure tiles are drawn below markers
        />

        {/* Display markers for each event */}
        {eventLocations.map(event => (
          <Marker
            key={`event-${event.id}`}
            coordinate={{
              latitude: parseFloat(event.latitude),
              longitude: parseFloat(event.longitude),
            }}
          >
            {/* Custom Marker Icon */}
            <View style={styles.customEventMarker} />

            {/* Callout for event details */}
            <Callout>
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{event.title}</Text>
                <Text style={styles.calloutLocation}>{event.location}</Text>
                {event.start_date && (
                  <Text style={styles.calloutDate}>
                    {new Date(event.start_date).toLocaleDateString()}
                  </Text>
                )}
              </View>
            </Callout>
          </Marker>
        ))}

        {/* Optional: Display a custom marker for the user's location if passed as a prop */}
        {userLocation && (
          <Marker
            coordinate={{
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
            }}
            title="Votre position"
            pinColor="blue" // Differentiate user's location
          />
        )}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    overflow: 'hidden',
    marginVertical: 10,
    alignSelf: 'center',
  },
        map: {
          ...StyleSheet.absoluteFillObject,
        },
        calloutContainer: {
          width: 150, // Fixed width for better readability
          padding: 5,
        },
        calloutTitle: {
          fontWeight: 'bold',
          fontSize: 16,
          marginBottom: 2,
        },
        calloutLocation: {
          fontSize: 14,
          color: '#666',
          marginBottom: 2,
        },
        calloutDate: {
          fontSize: 12,
          color: '#999',
        },
        customEventMarker: {
          backgroundColor: '#5E8B7E', // Match cluster color for consistency
          width: 30,
          height: 30,
          borderRadius: 15,
          borderColor: '#fff',
          borderWidth: 2,
        },});

export default EventDisplayMap;
