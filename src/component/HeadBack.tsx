import { Icon } from '@rneui/base';
import React, { useContext } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';

import { useNavigation } from '@react-navigation/native';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

const HeadBack=(props: { title: string | number | bigint | boolean | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | React.ReactPortal | Promise<string | number | bigint | boolean | React.ReactPortal | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | null | undefined> | null | undefined; })=>{
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;
    const insets = useSafeAreaInsets();

    const [open, setOpen] = React.useState(false);
    const Navigation = useNavigation();
   return(
    <>
    <View style={[styles.contenair, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]} >
     
        <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
       
        <View style={{flexDirection:'row',marginLeft:10}}>
          <Icon
              name="arrow-left"
              containerStyle={{}}
              color={currentTheme.headerTextColor}
              size={30}
              type="feather"
              onPress={() => {Navigation.goBack()}}
            />
          
           
        </View>
             <Text style={{color:currentTheme.headerTextColor,textAlign:'center',justifyContent:'center',alignItems:'center',fontSize:20,}} >{props.title}</Text>
    </View>
    </> 
   ) 
}

const styles= StyleSheet.create({

    contenair:{
        height: '15%',
        backgroundColor:BootstrapColors.light,
        borderBottomLeftRadius:50,
        borderBottomRightRadius:50,
        justifyContent:'center',
        paddingHorizontal:15,
       // Removed paddingTop:10
    },
    titre:{
        fontSize:18,
        fontWeight: '900', 
        color:BootstrapColors.black ,
        textAlign:'center',
        flex:1   
    },
    inputSearch:{

        flex: 1, 
        height: 10,
        borderColor: 'gray',
        borderLeftWidth: 1,
        paddingLeft: 10 

    },   
    search:{
        marginTop:10,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        backgroundColor:BootstrapColors.light,
        borderRadius:50,
        width:'83%'

    }

})

export default HeadBack