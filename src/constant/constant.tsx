import { Image } from 'react-native';

export const drawerMenu = [
   {icone:'home',label:'home',navigateTo:'Home',type:'font-awesome'},
   {icone:'user-edit',label:'Profile',navigateTo:'profile',type:'font-awesome-5'},
   {icone:'settings',label:'Paramettre',navigateTo:'setting',type:'feather'},
   {icone:'envelope',label:'Nous-contactez',navigateTo:'contactez',type:'font-awesome'},
   {icone:'log-out',label:'Déconnexion',navigateTo:'logout',type:'feather'}
   
]

export const eventsData = [
  {
    id: '1',
    nom: 'Concert de Rock',
    adresse: '123 Rue de la Musique, Paris',
    date: '15 NOV',
    image: Image.resolveAssetSource(require('../img/paster.jpg')).uri,
    liked: false,
    categorie: 'Musique',
    userId: 'user-1',
    latitude: 48.8566,
    longitude: 2.3522,
  },
  {
    id: '2',
    nom: 'Festival de Jazz',
    adresse: '456 Avenue du Swing, Lyon',
    date: '20 NOV',
    image: Image.resolveAssetSource(require('../img/paster1.jpg')).uri,
    liked: true,
    categorie: 'Musique',
    userId: 'user-2',
    authorizedUsers: ['user-1'],
    latitude: 45.7640,
    longitude: 4.8357,
  },
  {
    id: '3',
    nom: 'Exposition d\'Art Moderne',
    adresse: '789 Boulevard des Arts, Marseille',
    date: '25 NOV',
    image: Image.resolveAssetSource(require('../img/paster.jpg')).uri,
    liked: false,
    categorie: 'Art',
    userId: 'user-1',
    latitude: 43.2965,
    longitude: 5.3698,
  },
  {
    id: '4',
    nom: 'Spectacle de Danse',
    adresse: '101 Place de la Danse, Lille',
    date: '30 NOV',
    image: Image.resolveAssetSource(require('../img/paster1.jpg')).uri,
    liked: true,
    categorie: 'Spectacle',
    userId: 'user-2',
    latitude: 50.6292,
    longitude: 3.0573,
  },
];

export const usersData = [
  { id: 'user-1', name: 'John Doe', email: 'john.doe@example.com' },
  { id: 'user-2', name: 'Jane Smith', email: 'jane.smith@example.com' },
  { id: 'user-3', name: 'Peter Jones', email: 'peter.jones@example.com' },
];