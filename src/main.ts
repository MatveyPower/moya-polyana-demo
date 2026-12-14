import { createPinia } from "pinia";
import { createApp } from "vue";
import App from "./App";
import "@fontsource-variable/manrope";
import "./style.css";
createApp(App).use(createPinia()).mount("#app");
