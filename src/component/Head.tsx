import React, { useContext } from 'react';
import { StatusBar, View, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { BootstrapColors } from '../constant/couleur'
import { Icon } from '@rneui/base'
import { useNavigation } from '@react-navigation/native';
import { DrawerActions } from '@react-navigation/native';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

interface Props {
    open: () => void;
    onNotificationPress?: () => void;
    notificationCount?: number; // Add this prop
}

const Head: React.FC<Props> = (props) => {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;
    const Navigation = useNavigation();

   return(
    <View style={[styles.contenair, { backgroundColor: currentTheme.headerColor }]} >
        <StatusBar backgroundColor={currentTheme.headerColor} />
        <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:15,marginBottom:10}}>
          <Icon
              name="menu"
              containerStyle={{marginTop:10}}
              color={currentTheme.headerTextColor}
              size={30}
              type="material-community"
              onPress={() => {Navigation.dispatch(DrawerActions.openDrawer())}}
            />
             <View>
                <Icon
                name="bell-badge-outline"
                containerStyle={{marginTop:10}}
                color={currentTheme.headerTextColor}
                size={30}
                type="material-community"
                onPress={props.onNotificationPress}
                />
                {props.notificationCount && props.notificationCount > 0 && (
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{props.notificationCount}</Text>
                    </View>
                )}
            </View>
        </View>
        <Text style={[styles.titre, { color: currentTheme.headerTextColor }]}>Trouver les</Text>
        <Text style={[styles.titre, { color: currentTheme.headerTextColor }]}>événements à la mode</Text>

         <View style={{flexDirection:'row',width:'100%'}}> 
            <View style={ styles.search}>
                <Icon name="search" size={20} color="#555" style={{ marginRight: 10}}  />
                <TextInput
                    style={styles.inputSearch}
                    placeholder="Rechercher..."
                />
            </View>

            <TouchableOpacity onPress={()=>{props.open()}} style={{backgroundColor:BootstrapColors.primary,width:'30%',borderRadius:50,alignItems:'center',justifyContent:'center',left:-50,marginTop:10}} >
                <View style={{flexDirection:'row'}}>
                    <Icon name="filter-list" size={20} color="#555" style={{ backgroundColor:BootstrapColors.primary, borderRadius:50,marginRight:5 }}   />
                    <Text style={{color:BootstrapColors.light}}>Filtre</Text>
                </View>
            </TouchableOpacity>
        </View>   
    </View>
   ) 
}

const styles= StyleSheet.create({
    contenair:{
        height: '25%',
        backgroundColor:BootstrapColors.info,
        borderBottomLeftRadius: 50,
        borderBottomRightRadius:50,
        padding:10
    },
    titre:{
        fontSize:16,
        fontWeight: '900', 
        color: BootstrapColors.black ,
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
    },
    badge: {
        position: 'absolute',
        right: -5,
        top: 5,
        backgroundColor: 'red',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    }
})

export default Head
