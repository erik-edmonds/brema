# The world's homeless dogs

An interactive dashboard of homeless dogs in shelters and on the streets across 74 countries: the 20 in the [State of Pet Homelessness Index](https://www.stateofpethomelessness.com/), plus modeled estimates for the rest of South America, northern and southern Africa, Eastern Europe and Southeast Asia. Five linked views share one set of filters: a dot timeline, a world bubble map, a per-country bar chart, a dog list and a detail card with a drawn portrait.

The layout and interaction model come from the Nobel Prize dashboard in Kyran Dale's *Data Visualization with Python and JavaScript*, rebuilt in Next.js and React with D3.

## What's real and what's synthetic

- **Real:** for the 20 indexed countries, the count of homeless dogs split into shelter and street (from the index). Population and GDP per head for all 74 countries (World Bank).
- **Modeled:** the shelter and street counts for the other 54 countries. `pipeline/model_countries.py` gives each one the per-person rates of the three indexed countries most like it. That means the same street-dog profile (`priors.PROFILE`), the closest GDP per head on a log scale, and a penalty for being in another region. The rates are averaged geometrically, weighted toward the closest match, scaled to the country's population and rounded to three significant figures. These countries are hatched on the map and the bars, and their tooltips name the countries they're based on.
- **Synthetic:** every individual dog. `pipeline/synthesize.py` draws about 1,400 dogs and gives each a weight, so that weighted sums reproduce each country's total exactly, for shelters and streets separately. Shelters are oversampled so that all six reasons show up; the weights undo that. Reasons, ages, coats, names and bios come from hand-set priors in `pipeline/priors.py` and `pipeline/names.py`.

"Eastern Europe" here is the broad sense: the former Eastern Bloc, the Baltics and the Balkans, Russia included. "Southern Africa" is the mainland SADC countries south of the Congo basin, plus Madagascar. Both lists are in `pipeline/countries_meta.py`.

## Run it

```sh
nvm use            # Node 22
yarn
yarn dev           # http://localhost:3000
yarn build         # static export to out/
```

## Rebuild the data

```sh
cd pipeline
python3 fetch_index.py      # query the index + World Bank, save raw/, write index_countries.csv
python3 model_countries.py  # estimate the other 54 countries, write modeled_countries.csv
python3 synthesize.py       # write src/data/countries.json and dogs.json
python3 -m unittest -v      # weights reproduce every total, model sanity, determinism, schema
```

`fetch_index.py --offline` re-parses the saved responses in `pipeline/raw/` without network access. The pipeline uses only the Python standard library.

## Layout

```
pipeline/            data: fetch, synthesize, tests
src/app/             page (server component reads the JSON at build time)
src/components/      Timeline, WorldMap, CountryBars, DogList, DogCard, DogPortrait, FilterBar
src/lib/viz/         store (filters + derived data), aggregation, palette
docs/                design system
```

## Next: predictions

The synthetic dogs carry fields shaped like the Austin Animal Center's intake records (sex and neuter status, intake type, age, breed group, colour). The planned model trains on those real Austin outcomes rather than on the synthetic dogs. It then runs in the browser (ONNX) to estimate each dog's chance of adoption.
