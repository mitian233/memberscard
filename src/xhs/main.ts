import './runtimeCompat';
import '@/assets/main.css';
import './layout.css';
import './editorCompat.css';
import { createApp } from 'vue';
import CardEditorView from '@/views/CardEditorView.vue';
import { setupWindowLayout } from './windowLayout';

setupWindowLayout();
createApp(CardEditorView, { initialTemplateId: 'current' }).mount('#app');
