import { Dialog } from '@rneui/base';
import { format } from 'date-fns';
import { useCallback, useState } from "react";
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, {
  SheetManager,
  SheetProps,
  registerSheet,
} from "react-native-actions-sheet";
import { Calendar } from 'react-native-calendars';
import DropDownPicker from 'react-native-dropdown-picker';
import CategorieFilter from "../component/CategorieFilter";
import InputPrice from '../component/InputRange';
import { BootstrapColors, categories } from "../constant/couleur";
import { stylesApp } from "../style/style";

interface DropdownItem {
  label: string;
  value: string;
}

// Define the structure of our filters
interface Filters {
  category: string;
  datePreset: string | null; // 'today', 'this_weekend', 'next_weekend'
  startDate: string;
  endDate: string;
  location: string | null;
  priceRange: { min: number; max: number };
}

// Extend SheetProps to include our custom props
interface MySheetProps extends SheetProps<'mysheet'> {}

function MySheet(props: MySheetProps) {
  const { t } = useTranslation();
  console.log('MySheet - t("mySheet.filter"):', t('mySheet.filter'));
  console.log('MySheet - t("eventForm.categories.electronic.name"):', t('eventForm.categories.electronic.name'));
  const { payload } = props; // Destructuration de payload
  // State for all filters, initialized by payload
  const [filters, setFilters] = useState<Partial<Filters>>(payload?.initialFilters || {});

  // State for UI controls
  const [open, setOpen] = useState(false);
  const [isStartDatePicker, setIsStartDatePicker] = useState(false);
  const [isEndDatePicker, setIsEndDatePicker] = useState(false);
  
  // Dummy items for location picker
  const [items, setItems] = useState<DropdownItem[]>(() => {
    const cityItems = payload?.availableCities || [];
    return [
      { label: t('mySheet.allLocations'), value: null }, // Nouvelle option pour désélectionner
      { label: t('mySheet.closestToMe'), value: 'closest_to_me' },
      ...cityItems
    ];
  });

  if (!payload) {
    return null;
  }
  const { onApply, availableCities } = payload;

  const handleCategoryPress = (categoryName: string) => {
    setFilters(prev => ({
      ...prev,
      category: prev.category === categoryName ? undefined : categoryName,
    }));
  };

  const handleDatePresetPress = (preset: string) => {
    setFilters(prev => ({
      ...prev,
      datePreset: prev.datePreset === preset ? undefined : preset,
      startDate: undefined, // Presets override custom dates
      endDate: undefined,
    }));
  };

  const handleDayPress = (day: { dateString: string; }) => {
    if (isStartDatePicker) {
      setFilters(prev => ({ ...prev, startDate: day.dateString, datePreset: undefined }));
      setIsStartDatePicker(false);
    }
    if (isEndDatePicker) {
      setFilters(prev => ({ ...prev, endDate: day.dateString, datePreset: undefined }));
      setIsEndDatePicker(false);
    }
  };

  const handleApply = () => {
    onApply(filters);
    SheetManager.hide(props.sheetId);
  };

  const handleClose = () => {
    SheetManager.hide(props.sheetId);
  };

  const handlePriceRangeChange = useCallback((range: { min: number; max: number }) => {
    setFilters(prev => ({ ...prev, priceRange: range }));
  }, [setFilters]);

  return (
    <ActionSheet id={props.sheetId} gestureEnabled={true} containerStyle={{height:'94%',borderTopLeftRadius: 50,borderTopRightRadius:50}}>
       <ScrollView>
         <View style={{marginTop:20,paddingLeft:'5%',marginRight:'5%'}}>
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black}}>{t('mySheet.filter')}</Text>
                
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 10 }}>
                        {categories.map((categorie) => (
                            <CategorieFilter
                                key={categorie.id}
                                name={categorie.nomIcone}
                                type={categorie.typeIcone}
                                categorie={t(categorie.translationKeyName)}
                                isSelected={filters.category === categorie.name}
                                onPress={() => handleCategoryPress(categorie.name)}
                            />
                        ))}
                    </View>   
                </ScrollView> 
                
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13 }}>{t('mySheet.timeAndDate')}</Text>
                <View style={{alignItems:'center',flexDirection: 'row', flexWrap: 'wrap'}}>
                        <TouchableOpacity 
                          onPress={() => handleDatePresetPress('today')}
                          style={[stylesApp.boutonFilter ,{backgroundColor: filters.datePreset === 'today' ? BootstrapColors.black: BootstrapColors.light , marginRight:5,width:'25%'}]}
                        >
                          <Text style={[stylesApp.texteBoutonFilter,{color:filters.datePreset === 'today' ? BootstrapColors.light: BootstrapColors.bordureBouton}]}>{t('mySheet.today')}</Text>
                        </TouchableOpacity> 

                        <TouchableOpacity
                          onPress={() => handleDatePresetPress('this_weekend')}
                          style={[stylesApp.boutonFilter ,{backgroundColor: filters.datePreset === 'this_weekend' ? BootstrapColors.black: BootstrapColors.light, marginRight:5,width:'29%'}]}
                        >
                          <Text style={[stylesApp.texteBoutonFilter,{color:filters.datePreset === 'this_weekend' ? BootstrapColors.light: BootstrapColors.bordureBouton}]}>{t('mySheet.thisWeekend')}</Text>
                        </TouchableOpacity> 

                        <TouchableOpacity
                          onPress={() => handleDatePresetPress('next_weekend')}
                          style={[stylesApp.boutonFilter ,{width:'40%',backgroundColor: filters.datePreset === 'next_weekend' ? BootstrapColors.black: BootstrapColors.light }]}
                        >
                          <Text style={[stylesApp.texteBoutonFilter ,{color:filters.datePreset === 'next_weekend' ? BootstrapColors.light: BootstrapColors.bordureBouton}]}>{t('mySheet.nextWeekend')}</Text>
                        </TouchableOpacity> 
                </View>
                
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13,marginTop:40 }}>{t('mySheet.selectPeriod')}</Text>
                <View style={{alignItems:'center',flexDirection: 'row', flexWrap: 'wrap'}}>
                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor: BootstrapColors.light , marginRight:5,width:'48%'}]} onPress={() => setIsStartDatePicker(true)}>
                          <Text style={[stylesApp.texteBoutonFilter,{color: BootstrapColors.bordureBouton}]}>{t('mySheet.start')} : {filters.startDate ? format(new Date(filters.startDate), "dd/MM/yy") : 'JJ/MM/AA'} </Text>
                        </TouchableOpacity> 

                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor:  BootstrapColors.light, marginRight:5,width:'48%'}]} onPress={() => setIsEndDatePicker(true)}>
                          <Text style={[stylesApp.texteBoutonFilter,{color:BootstrapColors.bordureBouton}]}>{t('mySheet.end')} : {filters.endDate ? format(new Date(filters.endDate), "dd/MM/yy") : 'JJ/MM/AA'} </Text>
                        </TouchableOpacity> 
                </View>
                
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13,marginTop:40 }}>{t('mySheet.location')}</Text>
                <View>  
                    <DropDownPicker
                            listMode="SCROLLVIEW"
                            open={open}
                            value={filters.location || null}
                            items={items}
                            setOpen={setOpen}
                            setValue={(setterFunction) => {
                                setterFunction((currentValue: string | null) => {
                                    setFilters(prev => ({...prev, location: currentValue}));
                                    return currentValue; 
                                });
                            }}
                            setItems={setItems}
                            searchable={true}
                            placeholder={t('mySheet.selectCityPlaceholder')}
                            style={{borderColor:BootstrapColors.bordureBouton,borderRadius:13}}
                            containerStyle={{borderColor:BootstrapColors.bordureBouton}}
                            dropDownContainerStyle={{borderColor:BootstrapColors.bordureBouton}}
                        />
                </View>
                
                <Text style={{fontWeight:'bold',fontSize:16,color:BootstrapColors.black,marginBottom:13,marginTop:40 }}>{t('mySheet.price')}</Text>
                <View>
                    <InputPrice 
                      onChange={handlePriceRangeChange} 
                      initialMaxPrice={filters.priceRange?.max || 0} // Passer la valeur initiale du filtre
                    />
                </View>

                <View style={{ marginBottom:10, marginTop: 40, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'}}>
                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor: BootstrapColors.light , width:'48%'}]} onPress={handleClose}>
                          <Text style={[stylesApp.texteBoutonFilter,{color: BootstrapColors.bordureBouton}]}>{t('mySheet.close')}</Text>
                        </TouchableOpacity> 

                        <TouchableOpacity style={[stylesApp.boutonFilter ,{backgroundColor:  BootstrapColors.black, width:'48%'}]} onPress={handleApply}>
                          <Text style={[stylesApp.texteBoutonFilter,{color:BootstrapColors.light}]}>{t('mySheet.apply')} </Text>
                        </TouchableOpacity> 
                </View>

        </View>
        </ScrollView>
        <Dialog
          isVisible={isStartDatePicker || isEndDatePicker}
          onBackdropPress={() => {
            setIsStartDatePicker(false);
            setIsEndDatePicker(false);
          }}
          overlayStyle={{backgroundColor: BootstrapColors.light}}
        >
          <Calendar onDayPress={handleDayPress}
                markedDates={{
                  [filters.startDate || '']: {selected: true, startingDay: true, color: 'green'},
                  [filters.endDate || '']: {selected: true, endingDay: true, color: 'green'}
                }}
               style={{ width: '100%' }}
        />
       </Dialog>
    </ActionSheet>
  );
}

registerSheet("mysheet", MySheet);

export default MySheet;