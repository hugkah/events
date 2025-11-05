import React from 'react'
import { StyleSheet } from 'react-native'
import { BootstrapColors } from '../constant/couleur'

export const stylesApp = StyleSheet.create({
   button: {
      padding: 5,
      borderRadius: 5,
    },
    buttonText: {
      color: '#ffffff',
      fontSize: 14,
      justifyContent: 'center',
      textAlign: 'center',
    },
    boutonFilter:{
      borderWidth:1,
      borderColor:BootstrapColors.bordureBouton,
      height:46,justifyContent:'center',
      padding: 5,
      borderRadius: 13,
     
    },
    texteBoutonFilter:{
        fontSize: 14,
        justifyContent: 'center',
        textAlign: 'center',
      
    }
})