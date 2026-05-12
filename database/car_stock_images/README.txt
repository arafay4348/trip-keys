
Car stock images (database/car_stock_images/)
===========================================

Quick fill (generic landscape photos, not specific car models):
  php artisan cars:fetch-picsum-stock
  php artisan cars:download-images

Import order for each matched car:
  1) database/car_stock_images/{slug}.jpg (or .jpeg / .png) if the file exists
  2) Wikimedia Commons (see URLs in DownloadCarModelImages.php) — may HTTP 429 if too fast
  3) GD-generated placeholder (only if PHP has the GD extension enabled)

Slugs (filenames without extension can be .jpg/.jpeg/.png):
  fortuner.jpg
  sportage.jpg
  yaris.jpg
  sonata.jpg
  grande.jpg
  alto.jpg
  cultus.jpg
  mehran.jpg
  honda-city.jpg
  lancer.jpg

Manual Wikimedia Commons originals (real vehicle photos, CC licences — open the file page and use “Original file”):
  Fortuner — File:2020 Toyota Fortuner 2.4V.jpg
  Sportage — File:Kia Sportage (NQ5) 1X7A0319.jpg
  Yaris — File:Toyota GR Yaris RZ 1X7A0252.jpg
  Sonata — File:2020 Hyundai Sonata SEL (Quartz White), front right.jpg
  Grande — File:2015 Altis Grande.jpg
  Alto — File:OSAKA AUTO MESSE 2015 (119) - Navic ALTO HA36.JPG
  Cultus — File:Suzuki Cultus 002 (cropped).JPG
  Mehran — File:Mehran Model 2001 Right Side View At Lowari Pass,Chitral,KPK.jpg
  Honda City — File:2009 Honda City (GM2 MY09) VTi-L sedan (2011-01-13).jpg
  Lancer — File:2008 Mitsubishi Lancer ES.jpg

After saving JPGs with the names above, run:
  php artisan cars:download-images

Optional: slower Wikimedia attempts — increase seconds between cars:
  php artisan cars:download-images --sleep=20
