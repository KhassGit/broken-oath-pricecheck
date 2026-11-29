import {createApp} from 'vue'
import {createI18n} from 'vue-i18n'
import App from './App.vue'
import './overlay.css'
createApp(App).use(createI18n({legacy:false,locale:'ru',messages:{ru:{base:'База предмета',more:'Другие моды',raw:'Текст карточки'}}})).mount('#app')
