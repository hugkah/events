import React, { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Slider, Text, Icon } from '@rneui/themed';
import RangeSlider from 'rn-range-slider';
type SlidersComponentProps = {};

const Sliders: React.FunctionComponent<SlidersComponentProps> = () => {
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

  return (
    <View style={{backgroundColor:'red'}}>
      <RangeSlider
        style={styles.slider}
        min={0}
        max={100}
        step={1}
        floatingLabel
        renderThumb={renderThumb}
        renderRail={renderRail}
        renderRailSelected={renderRailSelected}
        renderLabel={renderLabel}
        renderNotch={renderNotch}
        low={low}
        high={high}
        onValueChanged={handleValueChange}
      />
    </View>
  );
};

const styles = {
  slider: {
    height: 80,
    padding: 10,
    marginTop: 10,
    
  },
  thumbStyle: {
    width: 20,
    height: 20,
    backgroundColor: 'blue',
    borderRadius: 10,
  },
  railStyle: {
    height: 4,
    flex: 1,
    backgroundColor: 'gray',
    borderRadius: 2,
  },
  railSelectedStyle: {
    height: 4,
    backgroundColor: 'blue',
    borderRadius: 2,
  },
  labelStyle: {
    textAlign: 'center' as const,
    color: 'blue',
  },
  notchStyle: {
    width: 10,
    height: 10,
    backgroundColor: 'blue',
    borderRadius: 5,
  },
};
export default Sliders;