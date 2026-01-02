import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { useTranslation } from "react-i18next";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import QRCode from "react-native-qrcode-svg";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { getModelColors, parseLocalizedDate } from './../ticketModels';

type ModernTicketProps = {
  name: string;
  event: string;
  date: string;
  location: string;
  ticketId: string;
};

const { width } = Dimensions.get("window");
const CARD_WIDTH = width * 0.92;
const CARD_HEIGHT = CARD_WIDTH * 0.45;

const ModernTicket: React.FC<ModernTicketProps> = ({
  name,
  event,
  date,
  location,
  ticketId
}) => {
  const { t, i18n } = useTranslation();
  
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onStart(() => {
      if (scale.value !== 1 || translateX.value !== 0 || translateY.value !== 0) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture, doubleTap);
  
  const parsedDate = parseLocalizedDate(date, i18n.language);

  let formattedLongDate: string;
  let formattedShortDate: string;

  if (parsedDate) {
    if (i18n.language.startsWith('en')) { // For English
      formattedLongDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'long', day: 'numeric' }).format(parsedDate);
      formattedShortDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }).format(parsedDate);
    } else { // Default to French
      formattedLongDate = new Intl.DateTimeFormat('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }).format(parsedDate);
      formattedShortDate = new Intl.DateTimeFormat('fr-FR', { year: 'numeric', month: 'short', day: 'numeric' }).format(parsedDate);
    }
  } else {
    formattedLongDate = t('ticket.unknownDate');
    formattedShortDate = t('ticket.unknownDate');
  }

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        {/* Bordure dorée */}
        <LinearGradient
          colors={["#d4af37", "#f7e28f", "#b8860b"]}
          style={styles.border}
        >
          {/* Fond noir */}
          <View style={styles.card}>
            
            {/* Colonne gauche – date verticale */}
            <View style={styles.leftSide}>
              <Text style={styles.leftText}>{formattedShortDate}</Text>
            </View>

            {/* Partie centrale */}
            <View style={styles.center}>
              <Text style={styles.topSmall}>{t('ticket.modern.youreInvited')}</Text>

              <LinearGradient
                colors={["#d4af37", "#ffd700", "#b8860b"]}
                style={styles.goldTextWrapper}
              >
                <Text style={styles.eventMain}>{event}</Text>
              </LinearGradient>

              <Text style={styles.subtitle}>{t('ticket.modern.countdown')}</Text>

              <View style={styles.infoRow}>
                <View>
                  <Text style={styles.label}>{t('ticket.modern.date')}</Text>
                  <Text style={styles.infoText}>{formattedLongDate}</Text>
                </View>
                <View>
                  <Text style={styles.label}>{t('ticket.modern.location')}</Text>
                  <Text style={styles.infoText}>{location}</Text>
                </View>
              </View>

              <Text style={styles.address}>{name}</Text>

          
              
            </View>

            {/* Colonne droite – QR Code */}
            <View style={styles.rightSide}>
              <QRCode
                value={ticketId}
                size={100}
                color="#000000ff"
                backgroundColor="white"
              />
              
            </View>

          </View>
        </LinearGradient>
      </Animated.View>
    </GestureDetector>
  );
};

export default ModernTicket;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginTop: "50%"
  },
  border: {
    padding: 4,
    borderRadius: 12
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#0a0a0a",
    borderRadius: 12,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    padding: 15
  },

  /* LEFT */
  leftSide: {
    width: "15%",
    justifyContent: "center",
    alignItems: "center",
    borderRightWidth: 2,
    borderRightColor: "#d4af37"
  },
  leftText: {
    transform: [{ rotate: "-90deg" }],
    fontSize: 22,
    fontWeight: "bold",
    color: "#d4af37"
  },

  /* CENTER */
  center: {
    width: "65%",
    paddingHorizontal: 10,
    justifyContent: "space-between"
  },
  topSmall: {
    color: "white",
    textAlign: "center",
    fontSize: 11,
    marginBottom: 10
  },
  goldTextWrapper: {
    alignSelf: "center"
  },
  eventMain: {
    fontSize: 32,
    fontWeight: "900",
    color: "transparent"
  },
  subtitle: {
    color: "#ccc",
    textAlign: "center",
    fontStyle: "italic",
    marginVertical: 6
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4
  },
  label: {
    color: "#d4af37",
    fontSize: 11
  },
  infoText: {
    color: "white",
    fontSize: 13
  },

  address: {
    color: "white",
    textAlign: "center",
    marginTop: 10
  },

  rsvpWrapper: {
    alignSelf: "flex-end",
    paddingHorizontal: 20,
    paddingVertical: 3,
    borderRadius: 6
  },


  /* RIGHT */
  rightSide: {
    width: "15%",
    justifyContent: "space-between",
    alignItems: "center",
    borderLeftWidth: 2,
    borderLeftColor: "#d4af37",
    paddingVertical: 10
  },
 
});
