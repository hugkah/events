import React, { useContext } from 'react';
import { View,StyleSheet,Text, TouchableOpacity } from 'react-native'
import { BootstrapColors } from '../constant/couleur'
import { Icon } from '@rneui/base'

import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

const Categorie = (props)=>{
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;

    return(
        <TouchableOpacity style={[styles.contenair, { backgroundColor: currentTheme.bottomTabIconActiveColor }]} onPress={props.onPress} >
              <Icon name={props.name} type={props.type} size={20} color={currentTheme.bottomTabColor} style={{marginRight:5 }}   />
              <Text style={{color:currentTheme.bottomTabColor}}>{props.categorie}</Text>
        </TouchableOpacity>
    )
}

const styles= StyleSheet.create({
  contenair:{
    flexDirection:'row',
    backgroundColor: BootstrapColors.primary,
    borderRadius:50,
    padding:5,
    marginRight:2
  }
})

export default Categorie