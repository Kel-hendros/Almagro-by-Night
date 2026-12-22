// Los textos de las piezas de Atlas salen en castellano, con sus propias traducciones.
//
// Va en un módulo aparte, que se importa antes que ninguna pieza de Atlas: varias arman sus
// textos al cargarse (las opciones de "Brilla", los nombres de las teclas), y los arman en el
// idioma que haya en ese momento.
import { setLocale } from '../atlas/i18n';
import { es } from '../atlas/i18n/locales/es';

setLocale('es', { es });
