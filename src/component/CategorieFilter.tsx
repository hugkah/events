import React from 'react'
import { View,StyleSheet,Text, TouchableOpacity } from 'react-native'
import { BootstrapColors } from '../constant/couleur'

import { Avatar, Icon } from '@rneui/base'

const CategorieFilter = (props: {
  name: string;
  type: string;
  categorie: string;
  onPress: () => void;
  isSelected: boolean;
})=>{
    return(
        <View style={styles.contenair}>
            <TouchableOpacity onPress={props.onPress} >
                <Avatar
                    size={70}
                    rounded
                    icon={{
                      name: props.name,
                      type: props.type,
                      size: 30,
                      color: props.isSelected ? BootstrapColors.light : BootstrapColors.bordureBouton
                    }}
                    containerStyle={{
                      borderWidth: 1,
                      borderColor: props.isSelected ? BootstrapColors.primary : BootstrapColors.bordureBouton,
                      backgroundColor: props.isSelected ? BootstrapColors.primary : 'transparent'
                    }}
                />
            </TouchableOpacity>
            <Text style={{
                color: props.isSelected ? BootstrapColors.primary : BootstrapColors.black,
                marginTop:20,
                fontWeight:'bold'
            }} >{props.categorie}</Text>
        </View>
    )
}

const styles= StyleSheet.create({
  contenair:{
    flexDirection:'column',
    height:120, // Adjusted height to make it more compact
    width: 80, // Added width
    padding:5,
    marginRight:10, // Adjusted margin
    alignItems: 'center',
    justifyContent: 'center', // Center content vertically
  }
})

export default CategorieFilter