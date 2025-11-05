import React from 'react'
import { View,StyleSheet,Text, TouchableOpacity } from 'react-native'
import { BootstrapColors } from '../constant/couleur'

import { Avatar, Icon } from '@rneui/base'

const CategorieFilter = (props)=>{
    return(
        <View style={styles.contenair}>
            <TouchableOpacity   >
                <Avatar
                    size={70}
                    rounded
                    icon={{name:props.name,type:props.type,size:30,color:BootstrapColors.bordureBouton}}
                    containerStyle={{borderWidth:1,borderColor:BootstrapColors.bordureBouton}}
                />
            </TouchableOpacity>
            <Text style={{color:BootstrapColors.black,marginTop:20,fontWeight:'bold'}} >{props.categorie}</Text>
        </View>
    )
}

const styles= StyleSheet.create({
  contenair:{
    flexDirection:'column',
    height:200,
    padding:5,
    marginRight:2,
    alignItems: 'center',
  }
})

export default CategorieFilter