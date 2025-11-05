import React, { useState } from "react";
import ActionSheet, {
  SheetManager,
  SheetProps,
  registerSheet,
} from "react-native-actions-sheet";
import { Text,View,ScrollView,Button ,TouchableOpacity} from "react-native";
import CategorieFilter from "../component/CategorieFilter";
import { BootstrapColors, categories } from "../constant/couleur";
import { stylesApp } from "../style/style";
import {Calendar, LocaleConfig} from 'react-native-calendars';
import { format } from 'date-fns';
import { Dialog } from '@rneui/base';
import DropDownPicker from 'react-native-dropdown-picker';
import RangeSlider from 'rn-range-slider';
import InputRange from './../component/InputRange';


function MySheet(props: SheetProps) {
   
    const [open, setOpen] = useState(false); 
  const [currentBouton,setCurrentBouton] = useState(2);
  const [selected, setSelected] = useState('');
  const dateAujourdhui = new Date();
 
  const dateFormatee = format(dateAujourdhui, "dd/MM/yyyy");
  const [visible1, setVisible1] = useState(false);
  const toggleDialog1 = () => {
    setVisible1(!visible1);
  };
  
    const [value, setValue] = useState(null);
    const [items, setItems] = useState([
        {label: 'Apple', value: 'apple'},
        {label: 'Banana', value: 'banana'},
        {label: 'Pear', value: 'pear'},
    ]);
  return (
    <ActionSheet id={props.sheetId} containerStyle={{height:'94%',borderTopLeftRadius: 50,borderTopRightRadius:50}}  >
       <ScrollView>
         <View style={{marginTop:20,paddingLeft:'5%',marginRight:'5%'}} >
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black  }} >Filtre</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{}} >
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap'}} >
                        {categories.map((categorie) => (
                            <CategorieFilter
                                key={categorie.id}
                                name={categorie.nomIcone}
                                type={categorie.typeIcone}
                                categorie={categorie.name}
                            />
                        ))}
                    </View>   
                </ScrollView> 
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13,marginTop:-40 }}> Heure & Date </Text>
                <View style={{alignItems:'center',flexDirection: 'row', flexWrap: 'wrap'}}>
                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor: currentBouton == 1 ? BootstrapColors.black: BootstrapColors.light ,
                            marginRight:5,width:'25%'}]} >
                        <Text style={[stylesApp.texteBoutonFilter,{color:currentBouton == 1 ? BootstrapColors.light: BootstrapColors.bordureBouton}]}>Aujourd'hui</Text>
                        </TouchableOpacity> 

                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor: currentBouton == 2 ? BootstrapColors.black: BootstrapColors.light ,
                            marginRight:5,width:'29%'}]} >
                        <Text style={[stylesApp.texteBoutonFilter,{color:currentBouton == 2 ? BootstrapColors.light: BootstrapColors.bordureBouton}]}>Ce weekend</Text>
                        </TouchableOpacity> 

                        <TouchableOpacity style={[stylesApp.boutonFilter ,{width:'40%',backgroundColor: currentBouton == 3 ? BootstrapColors.black: BootstrapColors.light }]} >
                        <Text style={[stylesApp.texteBoutonFilter ,{color:currentBouton == 3 ? BootstrapColors.light: BootstrapColors.bordureBouton}]}> Weekend prochain</Text>
                        </TouchableOpacity> 
                </View>
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13,marginTop:40 }}> Sélectionnez une période </Text>

                <View style={{alignItems:'center',flexDirection: 'row', flexWrap: 'wrap'}}>
                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor: BootstrapColors.light ,
                            marginRight:5,width:'48%'}]} onPress={()=>{toggleDialog1()}} >
                        <Text style={[stylesApp.texteBoutonFilter,{color: BootstrapColors.bordureBouton}]}>Début : {dateFormatee} </Text>
                        </TouchableOpacity> 

                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor:  BootstrapColors.light ,
                            marginRight:5,width:'48%'}]} onPress={()=>{toggleDialog1()}}  >
                        <Text style={[stylesApp.texteBoutonFilter,{color:BootstrapColors.bordureBouton}]}>Fin : {dateFormatee} </Text>
                        </TouchableOpacity> 
                </View>
                
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13,marginTop:40 }}> Lieu </Text>
                
                <View >  
                    <DropDownPicker
                            open={open}
                            value={value}
                            items={items}
                            setOpen={setOpen}
                            setValue={setValue}
                            setItems={setItems}
                            searchable={true}
                            placeholder={'Sélectionnez une ville'}
                            style={{borderColor:BootstrapColors.bordureBouton,borderRadius:13}}
                            containerStyle={{borderColor:BootstrapColors.bordureBouton}}
                            dropDownContainerStyle={{borderColor:BootstrapColors.bordureBouton}}
                            itemSeparatorStyle={{borderColor:BootstrapColors.bordureBouton}}
                            listChildLabelStyle={{borderColor:BootstrapColors.bordureBouton}}
                            searchContainerStyle={{borderColor:BootstrapColors.bordureBouton}}
                        />
                </View>
                <View>
                    <InputRange/>
                </View>

                <View style={{ marginBottom:10,flexDirection: 'row', flexWrap: 'wrap'}}>
                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor: BootstrapColors.light ,
                            marginRight:5,width:'48%'}]}  >
                        <Text style={[stylesApp.texteBoutonFilter,{color: BootstrapColors.bordureBouton}]}>FERMER</Text>
                        </TouchableOpacity> 

                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor:  BootstrapColors.black ,
                            marginRight:5,width:'48%'}]}  >
                        <Text style={[stylesApp.texteBoutonFilter,{color:BootstrapColors.light}]}>APPLIQUER </Text>
                        </TouchableOpacity> 
                </View>

        </View>
        </ScrollView>
        <Dialog
          isVisible={visible1}
          onBackdropPress={toggleDialog1}
          overlayStyle={{backgroundColor: BootstrapColors.light}}
        >
        <Calendar onDayPress={day => { setSelected(day.dateString);}}
                markedDates={{[selected]: {selected: true, disableTouchEvent: true, selectedColor: 'orange'}
              }} 
               style={{ width: '100%' }}
        />
       </Dialog>
    </ActionSheet>
  );
}

registerSheet("mysheet", MySheet);

export default MySheet;