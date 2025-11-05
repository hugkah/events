import React, { useCallback, useState } from 'react'
import { StatusBar, View,StyleSheet,Text, TextInput, TouchableOpacity } from 'react-native'
import { BootstrapColors } from '../constant/couleur'
import { Icon } from '@rneui/base'
import { Drawer } from 'react-native-drawer-layout';
import { Button } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import RangeSlider from 'rn-range-slider';
import { DrawerActions } from '@react-navigation/native';
const InputRange=()=>{
    const [low, setLow] = useState(0);
  const [high, setHigh] = useState(100);

  const handleValueChange = (low, high) => {
    setLow(low);
    setHigh(high);
  };

  const renderThumb = () => {
    return <View style={styles.thumbStyle} />;
  };

  const renderRail = useCallback(() => <View style={styles.railStyle} />, []);

  const renderRailSelected = () => {
    return <View style={styles.railSelectedStyle} />;
  };

  const renderLabel = (value) => {
    return <Text style={styles.labelStyle}>{value}</Text>;
  };

  const renderNotch = () => {
    return <View style={styles.notchStyle} />;
  };

   return(
    <>
                 <View style={{marginBottom:13,marginTop:40,justifyContent:'space-between',flexDirection:'row' }} >
                    <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black}}> Prix </Text>
                    <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black}}> {low} - {high} </Text>
                </View>
          <RangeSlider
                        style={styles.slider}
                        min={0}
                        max={100}
                        step={1}
                        floatingLabel
                        renderThumb={renderThumb}
                        renderRail={renderRail}
                        renderRailSelected={renderRailSelected}
                        low={low}
                        high={high}
                        onValueChanged={handleValueChange}
                      />
    </> 
   ) 
}

const styles = StyleSheet.create({
    slider: {
      height: 80,
      marginTop: 20,
    },
    thumbStyle: {
      width: 15,
      height: 15,
      backgroundColor: BootstrapColors.primary,
      borderRadius: 10,
    },
    railStyle: {
      flex: 1,
      height: 3,
      backgroundColor: BootstrapColors.bordureBouton, 
      borderRadius: 2,
    },
    railSelectedStyle: {
      height: 3,
      backgroundColor: BootstrapColors.primary,
      borderRadius: 2,
    },
    labelStyle: {
      textAlign: 'center' as 'center',
      color: 'blue',
    },
    notchStyle: {
      width: 10,
      height: 10,
      backgroundColor: 'blue',
      borderRadius: 5,
    },
  });
export default InputRange