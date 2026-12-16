/* Menü tarifleri (1 yetişkin porsiyonu, yaklaşık değerler). R(id, [trAd, enAd], dk, [[trMalzeme, enMalzeme, miktar],...], [[trAdım, enAdım],...], [trNot, enNot]) */
(function () {
  var D = window.KVB_MENU = { recipes: {}, rules: [] };
  function R(id, name, min, ing, steps, note) { D.recipes[id] = { id: id, name: name, min: min, ing: ing, steps: steps, note: note || null }; }
  /* kural: [regex TR, regex EN, tarif id (ya da null), görsel bileşen] */
  function M(tr, en, rid, comp) { D.rules.push({ tr: tr, en: en, rid: rid, comp: comp }); }
  var OIL = ['Zeytinyağı', 'Olive oil'], SALT = ['Tuz', 'Salt'], LEM = ['Limon suyu', 'Lemon juice'], WATER = ['Su', 'Water'];

  R('mercimek-corbasi', ['Mercimek çorbası', 'Lentil soup'], 30, [
    ['Kırmızı mercimek', 'Red lentils', '45 g (3 yemek kaşığı)'], ['Soğan', 'Onion', '30 g (¼ küçük)'], ['Havuç', 'Carrot', '30 g'], ['Patates', 'Potato', '40 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g (bir çimdik)'), WATER.concat('350 ml'), LEM.concat('5 ml')],
    [['Mercimeği yıkayıp süz. Soğan, havuç ve patatesi küçük doğra.', 'Rinse and drain the lentils. Chop the onion, carrot and potato small.'], ['Tencerede yağda soğanı 2–3 dakika kavur, sebzeleri ve mercimeği ekle.', 'Soften the onion in the oil for 2–3 minutes, then add the vegetables and lentils.'], ['Suyu ekle, kaynayınca kısık ateşte 20 dakika pişir.', 'Add the water, bring to the boil and simmer 20 minutes.'], ['Blenderdan geçir, tuzu ekle, servis ederken limon sık.', 'Blend, add the salt and squeeze lemon on top when serving.']],
    ['Tuzu en sona bırak, tadına bakarak ekle.', 'Add salt at the end and taste first.']);
  R('ezogelin', ['Ezogelin çorbası', 'Ezogelin soup (spiced red lentil soup)'], 35, [
    ['Kırmızı mercimek', 'Red lentils', '30 g (2 yemek kaşığı)'], ['İnce bulgur', 'Fine bulgur', '10 g (2 çay kaşığı)'], ['Soğan', 'Onion', '30 g'], ['Domates salçası', 'Tomato paste', '5 g (1 çay kaşığı)'], ['Kuru nane', 'Dried mint', '1 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('350 ml')],
    [['Soğanı yağda kavur, salçayı ekleyip 1 dakika çevir.', 'Fry the onion in the oil, add the paste and stir for 1 minute.'], ['Mercimek, bulgur ve suyu ekle; kaynayınca kısık ateşte 25 dakika pişir.', 'Add lentils, bulgur and water; simmer 25 minutes after it boils.'], ['Tuz ve naneyi ekle, 2 dakika daha kaynat.', 'Add salt and mint and simmer 2 more minutes.']], null);
  R('sebze-corbasi', ['Sebze çorbası', 'Vegetable soup'], 30, [
    ['Havuç', 'Carrot', '40 g'], ['Kabak', 'Courgette', '50 g'], ['Patates', 'Potato', '40 g'], ['Soğan', 'Onion', '20 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('350 ml')],
    [['Sebzeleri küp küp doğra.', 'Dice the vegetables.'], ['Soğanı yağda 2 dakika kavur, sebzeleri ekle, suyu ilave et.', 'Soften the onion in the oil, add the vegetables and the water.'], ['Yumuşayana kadar 20 dakika pişir, tuzla. İstersen blenderdan geçir.', 'Cook 20 minutes until soft, add salt. Blend if you like.']], null);
  R('brokoli-corbasi', ['Brokoli çorbası', 'Broccoli soup'], 25, [
    ['Brokoli', 'Broccoli', '120 g'], ['Patates', 'Potato', '50 g'], ['Soğan', 'Onion', '20 g'], ['Süt', 'Milk', '50 ml'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('250 ml')],
    [['Soğanı yağda kavur, patates ve brokoliyi ekle.', 'Soften the onion in the oil, add the potato and broccoli.'], ['Suyu ekle, 15 dakika pişir.', 'Add the water and cook 15 minutes.'], ['Blenderdan geçir, sütü ve tuzu ekleyip ısıtma kadar kaynat.', 'Blend, stir in the milk and salt and just heat through.']], null);
  R('izgara-tavuk', ['Izgara tavuk', 'Grilled chicken'], 20, [
    ['Tavuk göğsü (çiğ)', 'Chicken breast (raw)', '120 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), ['Kara biber, kekik', 'Black pepper, thyme', 'birer çimdik'], ['Limon', 'Lemon', '¼ dilim']],
    [['Tavuğu yarım parmak kalınlığında açıp baharat ve yağla 10 dakika beklet.', 'Flatten the breast to about 1 cm and rest it with the spices and oil for 10 minutes.'], ['Kızgın tavada ya da ızgarada her yüzü 5–6 dakika pişir.', 'Cook 5–6 minutes per side on a hot pan or grill.'], ['Ortası pembe kalmamalı. Tuzu ve limonu servis ederken ekle.', 'The middle must not stay pink. Add salt and lemon when serving.']], null);
  R('tavuk-sote', ['Tavuklu sebze sote', 'Chicken and vegetable sauté'], 25, [
    ['Tavuk göğsü (çiğ)', 'Chicken breast (raw)', '100 g'], ['Biber', 'Peppers', '50 g'], ['Kabak', 'Courgette', '50 g'], ['Domates', 'Tomato', '60 g'], ['Soğan', 'Onion', '30 g'], OIL.concat('7 ml (1,5 çay kaşığı)'), SALT.concat('1 g')],
    [['Tavuğu küp doğra, yağda 5 dakika, rengi dönene kadar çevir.', 'Dice the chicken and brown it in the oil for about 5 minutes.'], ['Soğan ve biberi ekle, 3 dakika çevir.', 'Add the onion and peppers and stir for 3 minutes.'], ['Kabak ve domatesi ekle, kapağı kapalı 10 dakika pişir, tuzla.', 'Add courgette and tomato, cover and cook 10 minutes, then add salt.']], null);
  R('izgara-kofte', ['Izgara köfte', 'Grilled köfte (meatballs)'], 20, [
    ['Az yağlı dana kıyma', 'Lean minced beef', '80 g'], ['Rendelenmiş soğan', 'Grated onion', '20 g'], ['Maydanoz', 'Parsley', '1 yemek kaşığı'], SALT.concat('1 g'), ['Kara biber, kimyon', 'Black pepper, cumin', 'birer çimdik'], ['Yağ (fırçalamak için)', 'Oil (for brushing)', '2,5 ml']],
    [['Tüm malzemeyi yoğur, 15 dakika buzdolabında dinlendir.', 'Knead everything together and rest it in the fridge for 15 minutes.'], ['Köfte şekli ver; yağ sürdüğün tavada ya da ızgarada her yüzü 4–5 dakika pişir.', 'Shape it and cook 4–5 minutes per side on a lightly oiled pan or grill.']], ['İçi iyice pişmeli, pembe kalmamalı.', 'It must be cooked through, with no pink inside.']);
  R('mercimekli-kofte', ['Mercimekli köfte', 'Mercimekli köfte (red lentil and bulgur balls)'], 40, [
    ['Kırmızı mercimek', 'Red lentils', '30 g'], ['İnce bulgur', 'Fine bulgur', '25 g'], ['Soğan', 'Onion', '25 g'], ['Salça', 'Tomato paste', '5 g (1 çay kaşığı)'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), ['Maydanoz, yeşil soğan', 'Parsley, spring onion', 'bir avuç'], ['Marul', 'Lettuce', '2 yaprak']],
    [['Mercimeği 90 ml suda yumuşayana kadar pişir. Ocaktan al, bulguru ekleyip kapağı kapat, 15 dakika bekle.', 'Cook the lentils in 90 ml water until soft. Off the heat, stir in the bulgur, cover and wait 15 minutes.'], ['Soğanı yağda kavur, salçayı ekle ve karışıma kat.', 'Fry the onion in the oil with the paste and mix it in.'], ['Tuzu ve doğranmış yeşillikleri ekle, ılıkken yoğur, şekil ver. Marul yaprağıyla servis et.', 'Add salt and chopped herbs, knead while warm and shape. Serve in lettuce leaves.']], null);
  R('balik-firin', ['Fırında sebzeli balık', 'Oven-baked fish with vegetables'], 30, [
    ['Balık fileto (levrek, çipura)', 'Fish fillet (sea bass, bream)', '130 g'], ['Domates', 'Tomato', '60 g'], ['Biber', 'Pepper', '40 g'], ['Soğan', 'Onion', '30 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), ['Limon', 'Lemon', '¼ dilim']],
    [['Fırını 180°C’ye ısıt. Sebzeleri halka doğra, tepsiye yay.', 'Heat the oven to 180°C. Slice the vegetables and spread them in a tray.'], ['Üzerine balığı koy, yağ, tuz ve limon ekle.', 'Lay the fish on top and add oil, salt and lemon.'], ['Folyoyla kapat, 20–25 dakika pişir.', 'Cover with foil and bake 20–25 minutes.']], null);
  R('balik-izgara', ['Izgara balık', 'Grilled fish'], 15, [
    ['Balık fileto (somon, çipura)', 'Fish fillet (salmon, bream)', '130 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), ['Limon', 'Lemon', '¼ dilim'], ['Yeşillik', 'Salad leaves', '60 g']],
    [['Balığı yağ ve tuzla ovala, 5 dakika bekle.', 'Rub the fish with oil and salt and rest 5 minutes.'], ['Kızgın tavada ya da ızgarada her yüzü 4–5 dakika pişir.', 'Cook 4–5 minutes per side on a hot pan or grill.'], ['Limon ve yeşillikle servis et.', 'Serve with lemon and salad leaves.']], null);
  R('kuru-fasulye', ['Kuru fasulye', 'Kuru fasulye (white bean stew)'], 60, [
    ['Kuru fasulye', 'Dried white beans', '50 g (ıslatılmamış)'], ['Soğan', 'Onion', '25 g'], ['Domates', 'Tomato', '50 g'], ['Salça', 'Tomato paste', '5 g (1 çay kaşığı)'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1,5 g'), WATER.concat('250 ml')],
    [['Fasulyeyi bir gece suda beklet, suyunu at.', 'Soak the beans overnight and drain.'], ['Soğanı yağda kavur, salça ve domatesi ekle.', 'Fry the onion in the oil, add the paste and tomato.'], ['Fasulye ve suyu ekle, yumuşayana kadar 45 dakika (düdüklüde 20 dk) pişir. Tuzu sona ekle.', 'Add beans and water and cook until soft, 45 minutes (20 in a pressure cooker). Add salt at the end.']], null);
  R('zeytinyagli-fasulye', ['Zeytinyağlı fasulye', 'Green beans cooked in olive oil'], 35, [
    ['Taze fasulye', 'Green beans', '150 g'], ['Soğan', 'Onion', '30 g'], ['Domates', 'Tomato', '60 g'], OIL.concat('7 ml (1,5 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('100 ml')],
    [['Fasulyenin uçlarını kır, 3 cm parçala.', 'Trim the beans and cut them in 3 cm pieces.'], ['Soğanı yağda kavur, fasulye, domates ve suyu ekle.', 'Soften the onion in the oil, add beans, tomato and water.'], ['Kapağı kapalı kısık ateşte 25–30 dakika pişir, tuzla. Ilık ya da soğuk yenir.', 'Cover and simmer 25–30 minutes, add salt. Good warm or cold.']], null);
  R('barbunya', ['Barbunya', 'Barbunya (borlotti bean stew)'], 60, [
    ['Kuru barbunya', 'Dried borlotti beans', '50 g (ıslatılmamış)'], ['Soğan', 'Onion', '25 g'], ['Havuç', 'Carrot', '30 g'], ['Salça', 'Tomato paste', '5 g (1 çay kaşığı)'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('250 ml')],
    [['Barbunyayı bir gece ıslat, suyunu at.', 'Soak the beans overnight and drain.'], ['Soğan ve havucu yağda kavur, salçayı ekle.', 'Fry the onion and carrot in the oil, add the paste.'], ['Barbunya ve suyu ekle, 40–45 dakika pişir, tuzla.', 'Add beans and water, cook 40–45 minutes and add salt.']], null);
  R('etli-sebze', ['Etli sebze yemeği', 'Vegetable stew with meat'], 45, [
    ['Dana kuşbaşı', 'Diced beef', '60 g'], ['Patlıcan, kabak, biber, domates', 'Aubergine, courgette, pepper, tomato', 'toplam 200 g'], ['Soğan', 'Onion', '30 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('150 ml')],
    [['Eti yağda mühürle, soğanı ekle.', 'Seal the beef in the oil and add the onion.'], ['Su ekleyip eti kısık ateşte 25 dakika pişir.', 'Add water and simmer the meat 25 minutes.'], ['Doğranmış sebzeleri ekle, 15 dakika daha pişir, tuzla.', 'Add the chopped vegetables, cook 15 more minutes and add salt.']], null);
  R('ispanak', ['Ispanak yemeği', 'Spinach stew'], 20, [
    ['Ispanak', 'Spinach', '200 g'], ['Soğan', 'Onion', '30 g'], ['Pirinç', 'Rice', '10 g (2 çay kaşığı)'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), LEM.concat('5 ml')],
    [['Ispanağı yıka, doğra. Soğanı yağda kavur.', 'Wash and chop the spinach. Soften the onion in the oil.'], ['Pirinç ve ıspanağı ekle, 3 yemek kaşığı su ilave et.', 'Add rice and spinach with 3 tablespoons of water.'], ['Kapağı kapalı 12–15 dakika pişir, tuz ve limonla servis et.', 'Cover and cook 12–15 minutes; finish with salt and lemon.']], null);
  R('firin-kabak', ['Fırında kabak', 'Oven-baked courgette'], 30, [
    ['Kabak', 'Courgette', '200 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), ['Sarımsak', 'Garlic', '1 diş'], ['Kekik', 'Thyme', '1 çimdik']],
    [['Kabağı yarım parmak kalınlığında dilimle.', 'Slice the courgette about 1 cm thick.'], ['Yağ, tuz, ezilmiş sarımsak ve kekikle karıştır.', 'Toss with the oil, salt, crushed garlic and thyme.'], ['200°C fırında 20–25 dakika, kenarları kızarana kadar pişir.', 'Bake at 200°C for 20–25 minutes until the edges colour.']], null);
  R('firin-sebze', ['Fırında sebze', 'Oven-baked vegetables'], 40, [
    ['Patlıcan', 'Aubergine', '100 g'], ['Biber', 'Pepper', '60 g'], ['Kabak', 'Courgette', '60 g'], ['Domates', 'Tomato', '60 g'], OIL.concat('7 ml (1,5 çay kaşığı)'), SALT.concat('1 g')],
    [['Sebzeleri iri doğra, yağ ve tuzla karıştır.', 'Cut the vegetables in large pieces and toss with oil and salt.'], ['200°C fırında 30–35 dakika, ara sıra çevirerek pişir.', 'Roast at 200°C for 30–35 minutes, turning now and then.']], null);
  R('zeytinyagli-sebze', ['Zeytinyağlı sebze', 'Vegetables cooked in olive oil'], 35, [
    ['Mevsim sebzesi (kabak, havuç, biber, domates)', 'Seasonal vegetables (courgette, carrot, pepper, tomato)', 'toplam 250 g'], ['Soğan', 'Onion', '30 g'], OIL.concat('7 ml (1,5 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('80 ml')],
    [['Soğanı yağda yumuşat, sebzeleri ekle.', 'Soften the onion in the oil and add the vegetables.'], ['Su ekle, kapağı kapalı kısık ateşte 25 dakika pişir, tuzla.', 'Add water, cover and simmer 25 minutes, then add salt.']], null);
  R('mucver', ['Mücver', 'Mücver (courgette fritters)'], 35, [
    ['Kabak (rendelenmiş)', 'Courgette (grated)', '150 g'], ['Yumurta', 'Egg', '1 adet (50 g)'], ['Un', 'Flour', '15 g (1 yemek kaşığı)'], ['Dereotu', 'Dill', 'bir avuç'], SALT.concat('1 g'), OIL.concat('5 ml (tepsiye)')],
    [['Rendelenmiş kabağı tuzlayıp 5 dakika beklet, suyunu iyice sık.', 'Salt the grated courgette, wait 5 minutes and squeeze out the water well.'], ['Yumurta, un ve dereotunu karıştır.', 'Mix in the egg, flour and dill.'], ['Yağlı tepsiye kaşıkla koy, 200°C fırında 20 dakika pişir. Yoğurtla servis et.', 'Spoon onto an oiled tray and bake at 200°C for 20 minutes. Serve with yoghurt.']], null);
  R('nohutlu-bulgur', ['Nohutlu bulgur pilavı', 'Bulgur pilaf with chickpeas'], 25, [
    ['Bulgur (kuru)', 'Bulgur (dry)', '50 g'], ['Haşlanmış nohut', 'Cooked chickpeas', '60 g'], ['Soğan', 'Onion', '20 g'], ['Domates', 'Tomato', '30 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('100 ml')],
    [['Soğanı yağda kavur, domatesi ekle.', 'Fry the onion in the oil and add the tomato.'], ['Bulguru ve nohutu ekle, 1 dakika çevir.', 'Add bulgur and chickpeas and stir for 1 minute.'], ['Sıcak suyu ve tuzu ekle, kısık ateşte 10 dakika pişir, 10 dakika demlen.', 'Add hot water and salt, simmer 10 minutes and let it rest 10 minutes.']], null);
  R('pilav-bulgur', ['Bulgur pilavı', 'Bulgur pilaf'], 20, [
    ['Bulgur (kuru)', 'Bulgur (dry)', '50 g'], ['Soğan', 'Onion', '20 g'], ['Domates', 'Tomato', '30 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('100 ml')],
    [['Soğanı yağda kavur, domatesi ekle.', 'Fry the onion in the oil and add the tomato.'], ['Bulguru ekle, sıcak su ve tuzla 10 dakika pişir, 10 dakika demlen.', 'Add the bulgur with hot water and salt, cook 10 minutes and rest 10 minutes.']], ['Bir porsiyon pişmiş bulgur yaklaşık 130–150 g gelir.', 'One portion of cooked bulgur is about 130–150 g.']);
  R('pilav-pirinc', ['Pirinç pilavı', 'Rice pilaf'], 25, [
    ['Pirinç (kuru)', 'Rice (dry)', '45 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('1 g'), WATER.concat('90 ml (sıcak)')],
    [['Pirinci ılık suda 10 dakika beklet, durula.', 'Soak the rice in warm water for 10 minutes and rinse.'], ['Yağda 1 dakika çevir, sıcak suyu ve tuzu ekle.', 'Stir in the oil for 1 minute, then add hot water and salt.'], ['Kısık ateşte kapağı kapalı 12 dakika pişir, 10 dakika demlen.', 'Cook covered on low heat for 12 minutes and rest 10 minutes.']], ['Bir porsiyon pişmiş pilav yaklaşık 130–150 g gelir.', 'One portion of cooked rice is about 130–150 g.']);
  R('nohutlu-salata', ['Nohutlu salata', 'Chickpea salad'], 10, [
    ['Haşlanmış nohut', 'Cooked chickpeas', '80 g'], ['Domates', 'Tomato', '80 g'], ['Salatalık', 'Cucumber', '60 g'], ['Kırmızı soğan', 'Red onion', '15 g'], ['Maydanoz', 'Parsley', 'bir avuç'], OIL.concat('5 ml (1 çay kaşığı)'), LEM.concat('10 ml (2 çay kaşığı)'), SALT.concat('0,5 g')],
    [['Her şeyi doğra, nohutla karıştır.', 'Chop everything and mix with the chickpeas.'], ['Yağ, limon ve tuzu ekle, hemen servis et.', 'Add oil, lemon and salt and serve right away.']], null);
  R('tavuklu-salata', ['Tavuklu salata', 'Chicken salad'], 15, [
    ['Haşlanmış ya da ızgara tavuk', 'Boiled or grilled chicken', '80 g'], ['Yeşillik', 'Salad leaves', '60 g'], ['Domates', 'Tomato', '60 g'], ['Salatalık', 'Cucumber', '50 g'], OIL.concat('5 ml (1 çay kaşığı)'), LEM.concat('10 ml'), SALT.concat('0,5 g')],
    [['Tavuğu didikle ya da doğra.', 'Shred or slice the chicken.'], ['Yeşillik ve sebzelerle karıştır.', 'Toss with the leaves and vegetables.'], ['Yağ, limon ve tuzla tatlandır.', 'Dress with oil, lemon and salt.']], null);
  R('ton-salata', ['Ton balıklı salata', 'Tuna salad'], 10, [
    ['Ton balığı (suda)', 'Tuna (in water)', '60 g (süzülmüş)'], ['Yeşillik', 'Salad leaves', '60 g'], ['Domates', 'Tomato', '60 g'], ['Salatalık', 'Cucumber', '50 g'], OIL.concat('5 ml (1 çay kaşığı)'), LEM.concat('10 ml'), SALT.concat('0 – 0,3 g')],
    [['Ton balığını iyice süz.', 'Drain the tuna well.'], ['Yeşillik ve sebzelerle karıştır.', 'Mix with the leaves and vegetables.'], ['Yağ ve limon ekle. Ton zaten tuzlu olduğu için tuzu tadına bakarak ekle.', 'Add oil and lemon. Tuna is already salty, so taste before adding salt.']], null);
  R('peynirli-salata', ['Peynirli salata', 'Salad with cheese'], 10, [
    ['Beyaz peynir', 'White cheese', '40 g'], ['Yeşillik', 'Salad leaves', '60 g'], ['Domates', 'Tomato', '60 g'], ['Salatalık', 'Cucumber', '50 g'], ['Zeytin', 'Olives', '3 adet'], OIL.concat('5 ml (1 çay kaşığı)'), LEM.concat('5 ml')],
    [['Sebzeleri doğra, peyniri küp kes.', 'Chop the vegetables and cube the cheese.'], ['Yağ ve limonla karıştır. Peynir ve zeytin tuzlu olduğu için ayrıca tuz ekleme.', 'Toss with oil and lemon. Cheese and olives are salty, so add no extra salt.']], null);
  R('salata', ['Yeşil salata', 'Green salad'], 10, [
    ['Marul / yeşillik', 'Lettuce / leaves', '80 g'], ['Domates', 'Tomato', '60 g'], ['Salatalık', 'Cucumber', '50 g'], OIL.concat('5 ml (1 çay kaşığı)'), LEM.concat('5 ml (1 çay kaşığı)'), SALT.concat('0,5 g')],
    [['Yeşilliği yıka, kurula ve ele parçala.', 'Wash, dry and tear the leaves.'], ['Sebzeleri ekle, yağ, limon ve tuzla karıştır.', 'Add the vegetables and toss with oil, lemon and salt.']], null);
  R('cacik', ['Cacık', 'Cacık (yoghurt with cucumber and garlic)'], 10, [
    ['Yoğurt', 'Yoghurt', '150 g'], ['Salatalık', 'Cucumber', '60 g'], ['Sarımsak', 'Garlic', '½ diş'], ['Nane ya da dereotu', 'Mint or dill', '1 çimdik'], SALT.concat('0,5 g'), WATER.concat('30 ml'), OIL.concat('2,5 ml')],
    [['Salatalığı rendele ya da küçük doğra.', 'Grate or finely dice the cucumber.'], ['Yoğurt, su, ezilmiş sarımsak ve tuzla çırp, salatalığı ekle.', 'Whisk the yoghurt with water, crushed garlic and salt and stir in the cucumber.'], ['Nane ve yağla servis et.', 'Serve with mint and a few drops of oil.']], null);
  R('ayran', ['Ayran', 'Ayran (salted yoghurt drink)'], 3, [
    ['Yoğurt', 'Yoghurt', '100 g'], WATER.concat('100 ml (soğuk)'), SALT.concat('0,5 g (bir çimdik)')],
    [['Hepsini çırp ya da şişede çalkala, soğuk iç.', 'Whisk or shake everything together and drink cold.']], null);
  R('yogurt', ['Yoğurt', 'Yoghurt'], 1, [['Sade yoğurt', 'Plain yoghurt', '150 g (1 küçük kase)']], [['Şekersiz, sade yoğurt seç. Meyve ya da ceviz ekleyebilirsin.', 'Choose plain, unsweetened yoghurt. Add fruit or walnuts if you like.']], null);
  R('menemen', ['Menemen', 'Menemen (eggs cooked with tomatoes and peppers)'], 15, [
    ['Yumurta', 'Eggs', '2 adet (100 g)'], ['Domates', 'Tomato', '100 g'], ['Biber', 'Pepper', '40 g'], ['Soğan (istersen)', 'Onion (optional)', '20 g'], OIL.concat('5 ml (1 çay kaşığı)'), SALT.concat('0,5 g'), ['Pul biber', 'Chilli flakes', '1 çimdik']],
    [['Biber (ve soğanı) yağda 3 dakika kavur.', 'Fry the pepper (and onion) in the oil for 3 minutes.'], ['Rendelenmiş domatesi ekle, suyunu çekene kadar 5 dakika pişir.', 'Add the grated tomato and cook 5 minutes until the juice reduces.'], ['Yumurtaları kır, tuzla, 2 dakika karıştırmadan pişir.', 'Crack in the eggs, add salt and cook 2 minutes, stirring gently.']], null);
  R('haslanmis-yumurta', ['Haşlanmış yumurta', 'Boiled egg'], 12, [['Yumurta', 'Eggs', '2 adet (100 g)'], WATER.concat('kaplayacak kadar'), SALT.concat('0,3 g (servis için)')],
    [['Yumurtaları kaynar suya bırak.', 'Lower the eggs into boiling water.'], ['Hafif sulu için 6, katı için 9–10 dakika pişir.', 'Cook 6 minutes for soft, 9–10 for hard.'], ['Soğuk suya al, kabuğunu soy.', 'Cool in cold water and peel.']], null);
  R('omlet', ['Sebzeli omlet', 'Vegetable omelette'], 12, [
    ['Yumurta', 'Eggs', '2 adet (100 g)'], ['Biber', 'Pepper', '30 g'], ['Domates', 'Tomato', '40 g'], ['Maydanoz', 'Parsley', '1 yemek kaşığı'], OIL.concat('3 ml (yarım çay kaşığı)'), SALT.concat('0,5 g')],
    [['Biber ve domatesi küçük doğra, yağda 2 dakika çevir.', 'Dice the pepper and tomato and stir them in the oil for 2 minutes.'], ['Çırpılmış yumurtayı, tuzu ve maydanozu ekle.', 'Pour in the beaten eggs with the salt and parsley.'], ['Kısık ateşte kapağı kapalı 4 dakika pişir, ikiye katla.', 'Cook covered on low heat for 4 minutes and fold in half.']], null);
  R('ispanakli-yumurta', ['Ispanaklı yumurta', 'Eggs with spinach'], 12, [
    ['Yumurta', 'Eggs', '2 adet (100 g)'], ['Ispanak', 'Spinach', '100 g'], ['Soğan', 'Onion', '15 g'], OIL.concat('4 ml'), SALT.concat('0,5 g')],
    [['Soğanı yağda kavur, ıspanağı ekle, 3 dakika solsun.', 'Soften the onion in the oil, add the spinach and let it wilt 3 minutes.'], ['Yumurtaları kır, tuzla, 3–4 dakika pişir.', 'Crack in the eggs, add salt and cook 3–4 minutes.']], null);
  R('yulaf', ['Yulaf', 'Oats'], 8, [
    ['Yulaf ezmesi', 'Rolled oats', '40 g (4 yemek kaşığı)'], ['Süt (ya da su)', 'Milk (or water)', '150 ml'], ['Muz', 'Banana', '½ adet (60 g)'], ['Tarçın', 'Cinnamon', '1 g (bir çimdik)']],
    [['Yulafı sütle kısık ateşte 5 dakika, ara ara karıştırarak pişir.', 'Cook the oats with the milk on low heat for 5 minutes, stirring now and then.'], ['Dilimlenmiş muzu ve tarçını üzerine ekle.', 'Top with sliced banana and cinnamon.']], null);
  R('suzme-yogurt', ['Süzme yoğurt, ceviz ve bal', 'Strained yoghurt with walnuts and honey'], 3, [
    ['Süzme yoğurt', 'Strained yoghurt', '150 g'], ['Ceviz içi', 'Walnuts', '15 g (3 adet)'], ['Bal', 'Honey', '5 g (1 çay kaşığı)'], ['Tarçın', 'Cinnamon', '1 çimdik']],
    [['Yoğurdu kaseye koy, cevizi kır, üzerine bal ve tarçın ekle.', 'Put the yoghurt in a bowl, crumble the walnuts over it and add honey and cinnamon.']], null);
  R('peynirli-tost', ['Peynirli tost', 'Cheese toastie'], 8, [
    ['Tam buğday ekmek', 'Wholewheat bread', '2 ince dilim (60 g)'], ['Beyaz peynir ya da kaşar', 'White cheese or kashar', '30 g'], ['Domates', 'Tomato', '2 dilim'], OIL.concat('yağsız tost makinesi ya da 2 ml')],
    [['Peyniri ve domatesi ekmeğin arasına koy.', 'Put the cheese and tomato between the slices of bread.'], ['Tost makinesinde ya da tavada her yüzü 2–3 dakika kızart.', 'Toast 2–3 minutes per side in a toaster press or pan.']], null);
  R('peynirli-kahvalti', ['Peynirli kahvaltı tabağı', 'Cheese breakfast plate'], 5, [
    ['Beyaz peynir', 'White cheese', '40 g'], ['Domates', 'Tomato', '80 g'], ['Salatalık', 'Cucumber', '60 g'], ['Zeytin', 'Olives', '4 adet (15 g)'], ['Tam buğday ekmek', 'Wholewheat bread', '1–2 ince dilim (30–40 g)'], ['Çay', 'Tea', 'şekersiz']],
    [['Peyniri dilimle, sebzeleri doğra, tabağa diz. Yanına ekmek ve şekersiz çay ekle.', 'Slice the cheese and vegetables and arrange them on a plate with bread and unsweetened tea.']], ['Peynir ve zeytin tuzludur, ayrıca tuz ekleme.', 'Cheese and olives are salty, so add no salt.']);

  /* ---- Eşleme kuralları (sıra önemli) ---- */
  M(/mercimek çorbası/i, /lentil soup/i, 'mercimek-corbasi', 'soup-lentil');
  M(/ezogelin/i, /ezogelin/i, 'ezogelin', 'soup-red');
  M(/brokoli çorbası/i, /broccoli soup/i, 'brokoli-corbasi', 'soup-green');
  M(/sebze çorbası/i, /vegetable soup/i, 'sebze-corbasi', 'soup-veg');
  M(/ızgara tavuk/i, /grilled chicken/i, 'izgara-tavuk', 'chicken');
  M(/tavuklu sebze|sebzeli tavuk/i, /chicken and vegetable/i, 'tavuk-sote', 'sote');
  M(/tavuklu salata/i, /chicken salad/i, 'tavuklu-salata', 'salad');
  M(/ton balıklı/i, /tuna salad/i, 'ton-salata', 'salad');
  M(/nohutlu salata/i, /chickpea salad/i, 'nohutlu-salata', 'salad');
  M(/peynirli salata/i, /salad with cheese/i, 'peynirli-salata', 'salad');
  M(/yeşil salata|^salata$/i, /green salad|^salad$/i, 'salata', 'salad');
  M(/ızgara köfte/i, /grilled köfte/i, 'izgara-kofte', 'kofte');
  M(/mercimekli köfte/i, /mercimekli köfte/i, 'mercimekli-kofte', 'kofte2');
  M(/fırında sebzeli balık/i, /oven-baked fish/i, 'balik-firin', 'fish');
  M(/ızgara balık/i, /grilled fish/i, 'balik-izgara', 'fish');
  M(/kuru fasulye/i, /kuru fasulye/i, 'kuru-fasulye', 'beans');
  M(/zeytinyağlı fasulye/i, /green beans/i, 'zeytinyagli-fasulye', 'greenbeans');
  M(/barbunya/i, /barbunya/i, 'barbunya', 'beans2');
  M(/etli sebze/i, /vegetable stew with meat/i, 'etli-sebze', 'stew');
  M(/ıspanak yemeği/i, /spinach stew/i, 'ispanak', 'greens');
  M(/ıspanaklı yumurta/i, /eggs with spinach/i, 'ispanakli-yumurta', 'egg');
  M(/fırında kabak/i, /oven-baked courgette/i, 'firin-kabak', 'veg');
  M(/fırında sebze|közlenmiş sebze/i, /oven-baked vegetables|roasted vegetables/i, 'firin-sebze', 'veg');
  M(/zeytinyağlı sebze|^sebze yemeği$/i, /vegetables cooked in olive oil|^vegetable stew$/i, 'zeytinyagli-sebze', 'veg');
  M(/mücver/i, /mücver/i, 'mucver', 'mucver');
  M(/nohutlu bulgur/i, /bulgur pilaf with chickpeas/i, 'nohutlu-bulgur', 'bulgur');
  M(/bulgur pilavı|^bulgur$/i, /bulgur pilaf$|^bulgur$/i, 'pilav-bulgur', 'bulgur');
  M(/pirinç pilavı|^pilav$/i, /rice pilaf/i, 'pilav-pirinc', 'rice');
  M(/cacık/i, /cacık/i, 'cacik', 'cacik');
  M(/ayran/i, /ayran/i, 'ayran', 'ayran');
  M(/menemen/i, /menemen/i, 'menemen', 'menemen');
  M(/haşlanmış yumurta|^yumurta$/i, /boiled egg|^egg$/i, 'haslanmis-yumurta', 'egg');
  M(/sebzeli omlet|sebzeli yumurta/i, /vegetable omelette|eggs with vegetables/i, 'omlet', 'omelet');
  M(/^yulaf$/i, /^oats$/i, 'yulaf', 'oat');
  M(/süzme yoğurt/i, /strained yoghurt/i, 'suzme-yogurt', 'yogurt');
  M(/peynirli tost/i, /cheese toastie/i, 'peynirli-tost', 'toast');
  M(/^peynir$/i, /^cheese$/i, 'peynirli-kahvalti', 'cheese');
  M(/^yoğurt$/i, /^yoghurt$/i, 'yogurt', 'yogurt');
  /* tarifsiz küçük kalemler: yalnızca görsel için */
  M(/^elma$/i, /^apple$/i, null, 'apple'); M(/^armut$/i, /^pear$/i, null, 'pear'); M(/mandalina/i, /mandarin/i, null, 'mandarin');
  M(/^muz$/i, /^banana$/i, null, 'banana'); M(/çilek|^meyve$/i, /strawberr|^fruit$/i, null, 'berry');
  M(/ceviz|badem|fındık/i, /walnut|almond|hazelnut/i, null, 'nuts'); M(/^havuç$/i, /^carrot$/i, null, 'carrot');
  M(/^ekmek|tam buğday ekmek/i, /bread/i, null, 'bread'); M(/^çay$/i, /^tea$/i, null, 'tea');
  M(/^zeytin$/i, /^olives$/i, null, 'olive'); M(/^domates$/i, /^tomato$/i, null, 'tomato'); M(/salatalık/i, /cucumber/i, null, 'cucumber');
  M(/yeşillik/i, /^greens$/i, null, 'leaf'); M(/^süt$/i, /^milk$/i, null, 'milk'); M(/turşu/i, /pickles/i, null, 'pickle');
  M(/^nohut$/i, /^chickpeas$/i, null, 'chickpea'); M(/tarçın|^bal\b/i, /cinnamon|honey/i, null, null);
})();
