# Revisión — martes 15-12-2026 (solo carrusel)

## Resultado final: OK (el diseñador aplicó las correcciones de las láminas 01, 02 y 03; revisado por el jefe el 15-12-2026)

Primera revisión: NO OK. Se devolvieron las láminas 01 y 03 al diseñador (caption.txt y textos.md ya estaban corregidos)

### Fuentes revisadas (15-12-2026)
- Dictamen DT N° 2000-D2/2026, de 07-12-2026: https://dt.gob.cl/legislacion/1624/w3-article-130016.html. Se abrió.
- Noticia DT del 10-12-2026: https://dt.gob.cl/portal/1627/w3-article-130024.html. Se abrió.
- bcn.cl, Código del Trabajo (https://www.bcn.cl/leychile/navegar?idNorma=207436): BLOQUEADO (el permiso de acceso no se respondió a tiempo). El art. 506 bis solo se confirma por el fragmento que cita el dictamen: "podrá conceder un plazo de, a lo menos, cinco días hábiles". Lo que dice el dictamen alcanza para publicar, pero el texto completo en bcn.cl queda sin verificar.

### Datos confirmados
- Rige para las fiscalizaciones que se inicien desde el 01-01-2027. OK.
- Aplica a empresas de 1 a 49 trabajadores (micro de 1 a 9 y pequeña de 10 a 49, CT art. 505 bis), contados al momento de constatar la infracción. OK.
- Plazo de al menos 5 días hábiles (de lunes a viernes, sin festivos; no tiene máximo). OK.
- Si corrige dentro del plazo, "no se aplica multa por esa infracción". OK.
- Rebaja de al menos 80 % al corregir dentro de 15 días hábiles (art. 511). No se usa en las piezas.

### ERROR de fondo: no son "2 casos"
El dictamen indica CUATRO casos sin plazo:
1. Riesgo inminente para la seguridad o la salud de los trabajadores (única excepción legal).
2. Infracción que causó un accidente del trabajo, cualquiera sea su gravedad.
3. La misma infracción ya tuvo plazo antes y no se corrigió.
4. Obligaciones de informar y suspender faenas ante un accidente fatal o grave (Ley 16.744 art. 76).
Solo la noticia de la DT nombra dos. Además, el dictamen dice "seguridad o salud", no "vida o salud".

### Correcciones ya hechas por el revisor
- caption.txt: "hay dos casos" pasa a "hay casos", con los 4 casos; "vida o la salud" pasa a "seguridad o la salud"; "5 días alcanzan" pasa a "Cinco días alcanzan" (una frase no se empieza con cifra).
- textos.md: actualizado con los textos nuevos de las láminas 1 y 3.

### Correcciones para el diseñador (html y png)
1. post/html/01.html y 01.png
   - Texto actual: `salvo 2 casos`
   - Texto correcto: `salvo excepciones` (deja el resaltado naranjo).
   - Defecto visual: el signo "¿" de "¿ME MULTAN" baja y tapa la "D" de "DE INMEDIATO?". Subir el line-height del h1 (por ejemplo de .92 a 1.0) o separar las dos líneas.
2. post/html/03.html y 03.png
   - Texto actual (ítem 1): `Riesgo inminente para vida o salud`
   - Texto correcto: `Riesgo inminente para la seguridad o salud`
   - Mantener el ítem 2: `Falla que causó un accidente`
   - Agregar el ítem 3: `Accidente grave o fatal: avisar y suspender faenas`
   - Agregar el ítem 4: `Falla ya plazada y no corregida`
   - Pie actual: `Dictamen DT 2000-D2/2026`. Pie correcto: `Dictamen DT 2000-D2/2026 · Ley 16.744 art. 76`
   - Hay espacio libre en la lámina. Si hace falta, bajar el h3 a unos 40px.
3. post/html/02.html (recomendado): la etiqueta `LO EXIGE` es demasiado fuerte, porque la ley dice "podrá conceder". Cambiarla por `FUENTE`.
4. Volver a generar vista-previa.jpg después de los cambios.

### Resto de la revisión: OK
- Son 4 láminas sencillas. La lámina 4 cierra con basesegura.cl/cotizar y contacto@basesegura.cl. No usa "Comenta DIAGNÓSTICO".
- Precios: matriz IPER y plan de emergencia desde $62.000 + IVA, referenciales, con el precio final en el diagnóstico gratis. Plan 2 va sin precio. Descuentos: solo −10 % (2 a 4 documentos) y −15 % (pack completo).
- El caption no promete "sin multa" en forma absoluta: lo condiciona a corregir en el plazo y nombra los casos sin plazo.
- Usa la voz "nosotros" ("te ayudamos", "te sugerimos", "vemos contigo"). No hay chilenismos. La ortografía está correcta.
- Tema nuevo: no está en publicado/temas.md ni en temas-usados.md. Está relacionado con el carrusel del 17-11 (art. 506 ter), pero el enfoque es distinto. Pilar 2, distinto del pilar 4 del reel del 14-12.
- Archivos: existe post/vista-previa.jpg. Hoy no se exigen reel ni LinkedIn.
