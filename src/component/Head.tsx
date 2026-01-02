import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Icon } from '@rneui/base';
import React, { useContext } from 'react';
import { StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
// Removed: import { useNavigation } from '@react-navigation/native';
// Removed: import { DrawerActions } from '@react-navigation/native';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

interface Props {
    onFilterPress?: () => void;
    onNotificationPress?: () => void;
    notificationCount?: number;
    onMenuPress?: () => void; // Add this prop
    searchKeyword?: string; // New prop for search input value
    onSearchChange?: (text: string) => void; // New prop for search input handler
}

const Head: React.FC<Props> = (props) => {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;
    const insets = useSafeAreaInsets();

   return(
    <View style={[styles.contenair, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]} >
        <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
        <View style={{flexDirection:'row',justifyContent:'space-between', paddingHorizontal: 15, alignItems: 'center'}}>
          <MaterialCommunityIcons
              name="menu"
              color={currentTheme.headerTextColor}
              size={30}
              onPress={props.onMenuPress} // Use the new prop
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
                {props.notificationCount !== undefined && props.notificationCount !== null && props.notificationCount > 0 && (
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{String(props.notificationCount)}</Text>
                    </View>
                )}
            </View>
        </View>
        <Text style={[styles.titre, { color: currentTheme.headerTextColor }]}>Trouver les</Text>
        <Text style={[styles.titre, { color: currentTheme.headerTextColor }]}>événements à la mode</Text>

         <View style={{flexDirection:'row',width:'100%', alignItems: 'center', paddingHorizontal: 15, marginTop: 10}}> 
            <View style={[ styles.search, { backgroundColor: currentTheme.backgroundColor, flex: 1, marginRight: 10 }]}>
                <Icon name="search" size={20} color={currentTheme.textColor} style={{ marginRight: 10, opacity: 0.7}}  />
                <TextInput
                    style={[styles.inputSearch, { color: currentTheme.textColor }]}
                    placeholder="Rechercher..."
                    placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                    value={props.searchKeyword} // Bind value
                    onChangeText={props.onSearchChange} // Bind change handler
                />
            </View>

            <TouchableOpacity onPress={props.onFilterPress} style={{backgroundColor:BootstrapColors.primary, borderRadius:50,alignItems:'center',justifyContent:'center', paddingVertical: 10, paddingHorizontal: 20 }} >
                <View style={{flexDirection:'row', alignItems: 'center',paddingHorizontal:5}}>
                    <Icon name="filter-list" size={20} color={BootstrapColors.light} style={{ marginRight:5 }}   />
                    <Text style={{color:BootstrapColors.light}}>Filtre</Text>
                </View>
            </TouchableOpacity>
        </View>   
    </View>
   ) 
}

const styles= StyleSheet.create({
    contenair:{
        height: '30%', // Increased height
        backgroundColor:BootstrapColors.info,
        borderBottomLeftRadius: 50,
        borderBottomRightRadius:50,
        paddingBottom: 20 // Added padding to the bottom
    },
    titre:{
        fontSize:16,
        fontWeight: '900', 
        color: BootstrapColors.black ,
        paddingHorizontal: 15,
    },
    inputSearch:{
        flex: 1, 
        height: 35, // Adjusted height to prevent text from being cut off
        borderColor: 'gray',
        borderLeftWidth: 1,
        paddingLeft: 8,
        textAlignVertical: 'center' // Ensures text is vertically centered on Android
    },   
    search:{
        marginTop:14,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 2, // Reduced vertical padding
        paddingHorizontal: 10, // Kept horizontal padding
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
