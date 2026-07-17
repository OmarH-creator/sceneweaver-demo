# SceneWeaver photorealistic asset prompt set

Tool: built-in OpenAI image generation (`image_gen`).

All outputs are synthetic demonstration imagery. They are intentionally labeled as staged or simulated inside the application.

## Base multiview generations

### Office incident

Create a photorealistic three-view handheld-phone capture of one rigid staged office: beige walls and gray carpet; one wood desk and open laptop; one toppled black office chair; one dark filing cabinet with open drawers; one yellow evidence marker numbered 3; one blue glove; scattered white papers; and one rear window. Preserve the same object identities, locations, and room layout in every view. Use realistic materials, neutral daylight, mild phone noise, lens distortion, and compression. No people, overlays, duplicated objects, or cartoon styling.

Selected original: `exec-ecaa0064-5295-45fe-b568-e30fd6f3ac32.png`

### Industrial skid

Create a photorealistic three-view handheld-phone capture of one rigid industrial pump skid inside a black steel wall bay: one long blue horizontal cylindrical pump/motor; one yellow valve handle; one separate galvanized vertical discharge riser with dark flanges; one circular gauge; one upper elbow; one blue rectangular skid; worn paint, metal scratches, bolt rust, and concrete floor. Preserve exact component identity and placement across views. No people, overlays, duplicated components, extra gauges, or stylization.

Selected original: `exec-630b261c-2a1c-4510-95a2-4d69e12e623e.png`

### Construction bay

Create a photorealistic three-view handheld-phone capture of one rigid unfinished construction bay: the same concrete columns; one red B14 plate; exposed galvanized studs; one large overhead rectangular HVAC duct; one round service riser; one stack of pale timber boards; one yellow safety guardrail; dusty slab and natural daylight. Preserve object count, identity, and spatial layout across viewpoints. No people, extra signs, duplicated columns, or cartoon styling.

Selected original: `exec-cc089ab9-82be-474d-ab08-c0089322f8f2.png`

### Rear-end collision

Create a photorealistic three-view handheld-phone capture of one fixed staged rear-end collision on wet asphalt: one silver sedan directly behind and in contact with one navy SUV; visible sedan hood deformation and SUV rear contact; one fixed roadside pole and rectangular sign; concrete retaining wall, curb, and lane markings. Preserve exact vehicle identity, inline order, contact point, pole, sign, and road layout across views. No people, emergency response, extra vehicles, labels, or cartoon styling.

Selected original: `exec-fb62e7a4-65a2-47e3-80da-cca9741f2d51.png`

## Consistency repairs

### Industrial B view

Regenerate one 16:9 right-side frame from the exact industrial A-frame world. Keep the gauge attached to the right-side vertical riser at the same physical elevation, remove the incorrect gauge from the blue cylinder, and create no second gauge. Preserve the pump, yellow handle, riser, flanges, elbow, skid, wall bay, floor, wear, and lighting.

Selected original: `exec-f67b3b7e-606c-42ce-9a4d-b46da5bc552b.png`

### Industrial C view

Regenerate one 16:9 high overview frame from the exact industrial A-frame world. Keep exactly one gauge attached to the right-side vertical riser and remove the freestanding gauge/post. Preserve every other component and material.

Selected original: `exec-318ee62a-d523-475a-abcc-dbc4daf151cd.png`

### Construction B view

Regenerate one 16:9 modest right-side frame from the exact construction A-frame world. Keep the same B14 column, timber stack, exposed studs, overhead duct and seam, round service pipe, and yellow guardrail visible with perspective-only movement. Do not duplicate the sign, columns, or structures.

Selected original: `exec-2d9af0a6-e638-4f42-849e-40bce2d17303.png`
