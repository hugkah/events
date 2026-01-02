import { useNavigation } from '@react-navigation/native';
import { Icon } from '@rneui/base';
import React, { useContext } from 'react';
import { StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

interface Props {
    title?: string;
    open: () => void;
    showBackButton?: boolean;
    onBackPress?: () => void;
    showSearch?: boolean;
    showNotificationIcon?: boolean;
    onNotificationPress?: () => void;
}

const Head: React.FC<Props> = (props) => {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;
    const styles = getStyles(currentTheme);
    const insets = useSafeAreaInsets();

    const navigation = useNavigation();
    
    const handleBackPress = () => {
        if (props.onBackPress) {
            props.onBackPress();
        } else {
            navigation.goBack();
        }
    };
    
    return(
    <>
        <View style={[styles.contenair, { paddingTop: insets.top }]} >
            <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
            
            <View style={styles.headerTop}>
                {props.showBackButton ? (
                    <TouchableOpacity style={styles.iconButton} onPress={handleBackPress}>
                        <Icon name="arrow-left" color={currentTheme.headerTextColor} size={30} type="material-community"/>
                    </TouchableOpacity>
                ) : <View style={styles.iconPlaceholder} />}
                
                <Text style={styles.titre} >{props.title || "Événements"}</Text>
                
                {props.showNotificationIcon ? (
                    <TouchableOpacity style={styles.iconButton} onPress={props.onNotificationPress}>
                        <Icon name='bell-outline' type='material-community' color={currentTheme.headerTextColor} size={25}/>
                    </TouchableOpacity>
                ) : <View style={styles.iconPlaceholder} />}
            </View>

            {props.showSearch !== false && (
                <View style={{flexDirection:'row',width:'100%'}}> 
                    <View style={ styles.search}>
                        <Icon name="search" size={20} color={currentTheme.textColor} style={{ marginRight: 10, opacity: 0.7}}  />
                        <TextInput
                            style={styles.inputSearch}
                            placeholder="Rechercher..."
                            placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                        />
                    </View>

                    <TouchableOpacity onPress={()=>{props.open()}} style={styles.filterButton} >
                        <View style={{flexDirection:'row'}}>
                            <Icon name="filter-list" size={20} color={BootstrapColors.primary} style={styles.filterIcon} />
                            <Text style={{color:BootstrapColors.light}} >Filtre</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            )}   
        </View>
    </> 
   ) 
}

const getStyles = (currentTheme: any) => StyleSheet.create({
    contenair: {
        height: '15%',
        backgroundColor: currentTheme.headerColor,
        borderBottomLeftRadius: 50,
        borderBottomRightRadius: 50,
        paddingHorizontal: 10 // Changed from padding: 10
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10 // Removed marginTop: 20
    },
    iconButton: {
        padding: 5,
        width: 40,
        alignItems: 'center'
    },
    iconPlaceholder: {
        width: 40,
    },
    titre: {
        fontSize: 25,
        fontWeight: '900',
        marginTop: 18, 
        color: currentTheme.headerTextColor,
        textAlign: 'center',
        flex: 1,
    },
    inputSearch: {
        flex: 1, 
        height: 8,
        borderColor: currentTheme.borderColor,
        borderLeftWidth: 1,
        paddingLeft: 10, 
        color: currentTheme.textColor,
    },   
    search: {
        marginTop: 10,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        backgroundColor: currentTheme.backgroundColor,
        borderRadius: 50,
        width: '80%'
    },
    filterButton: {
        backgroundColor:BootstrapColors.primary,
        width:'30%',
        borderRadius:50,
        alignItems:'center',
        justifyContent:'center',
        left:-50,
        marginTop:10
    },
    filterIcon: {
        backgroundColor:BootstrapColors.light, 
        borderRadius:50,
        marginRight:5 
    }
})

export default Head;