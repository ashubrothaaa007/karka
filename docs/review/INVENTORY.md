# Playable course inventory

Generated locally by `node scripts/audit-courses.mjs --write`. Run without the flag to check for drift.

One turn is one NPC prompt with a learner reply. Each scene has one additional closing line. Story slots, Kili cues and Cinema reuse dialogue. The counts indicate placements, including repetition. The last two original scenes remain side encounters. A headword is counted once per course after NFC normalization. This measures spelling, not distinct meanings.

Nodes are counted on a fresh path before any optional reviews. Kili pairs use the eight default local modes before conditional follow-ups. This report checks structure and example links only.

| Language | City | Units | Nodes | Cards | Headwords | Original scenes | Turns | Chapters | Story turns | Paper rows | Kili pairs | Frames | Quiz items |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tamil | Chennai | 8 | 56 | 40 | 40 | 8 | 24 | 6 | 21 | 12 | 24 | 9 | 3 |
| Malayalam | Kochi | 8 | 56 | 40 | 40 | 8 | 24 | 6 | 21 | 11 | 24 | 7 | 3 |
| Hindi | Delhi | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 13 | 24 | 7 | 3 |
| Telugu | Hyderabad | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 12 | 24 | 7 | 3 |
| Kannada | Bengaluru | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 13 | 24 | 7 | 3 |
| Bengali | Kolkata | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 11 | 24 | 7 | 3 |
| Marathi | Mumbai | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 11 | 24 | 7 | 3 |
| Gujarati | Ahmedabad | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 12 | 24 | 7 | 3 |
| Punjabi | Amritsar | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 11 | 24 | 7 | 3 |
| Odia | Bhubaneswar | 8 | 56 | 40 | 40 | 8 | 23 | 6 | 20 | 12 | 24 | 7 | 3 |
| Total | All | 80 | 560 | 400 | 400 | 80 | 232 | 60 | 202 | 118 | 240 | 72 | 30 |

## Tamil · Chennai (ta)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | At the tea stall | A Cup of Tea | Mani | 5 | 4 | 3 | 4 |
| 2 | Negotiating a fare | Catch an Auto | Kumar | 5 | 4 | 1 | 4 |
| 3 | Weighing vegetables | Visit the Market | Selvi | 5 | 3 | 5 | 3 |
| 4 | A bus to the beach | Find the Right Bus | Murugan | 5 | 3 | 4 | 3 |
| 5 | Finding a platform | Chennai Central | Revathi | 5 | 3 | 2 | 3 |
| 6 | Breakfast & filter coffee | Order Breakfast | Gopal | 5 | 3 | 6 | 4 |
| 7 | Snacks at Marina | Sundal by the Sea | Priya | 5 | 2 | Side | — |
| 8 | Choosing a storybook | A Story to Take Home | Arun | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Shopping list → Today’s menu

Cinema · Tea for the early shift · Story level 3

## Malayalam · Kochi (ml)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Tea & requests | One Strong Chai | Biju | 5 | 4 | 3 | 4 |
| 2 | Getting a ride | Catch an Auto | Ravi | 5 | 4 | 1 | 4 |
| 3 | Prices & quantities | Visit the Market | Latha | 5 | 3 | 5 | 3 |
| 4 | Routes & tickets | Bus to Fort Kochi | Nasir | 5 | 3 | 4 | 3 |
| 5 | Asking for directions | Find the Railway Platform | Meera | 5 | 3 | 2 | 3 |
| 6 | Ordering lunch | Order a Kerala Meal | Jose | 5 | 3 | 6 | 4 |
| 7 | Out with friends | A Sunset Walk | Anu | 5 | 2 | Side | — |
| 8 | Meeting people | A New Neighbour | Hari | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Shopping list → Today’s menu

Cinema · The bus by the jetty · Story level 4

## Hindi · Delhi (hi)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Polite requests | Ginger Chai | Mohan | 5 | 4 | 3 | 4 |
| 2 | Arranging a ride | An Auto to the Market | Deepak | 5 | 3 | 1 | 3 |
| 3 | Produce by the bunch | Fresh Greens | Meena | 5 | 3 | 5 | 3 |
| 4 | Catching the bus | Bus to India Gate | Rajesh | 5 | 3 | 4 | 3 |
| 5 | Finding the exit | Which Metro Exit? | Neha | 5 | 3 | 2 | 3 |
| 6 | Flavours and preferences | A Plate of Chaat | Pawan | 5 | 3 | 6 | 4 |
| 7 | Asking a favour | A Photo at the Gate | Asha | 5 | 2 | Side | — |
| 8 | Choosing a book | A Story in Hindi | Vivek | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Market receipt → Today’s menu

Cinema · The right exit · Original unit 5

## Telugu · Hyderabad (te)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | A café greeting | An Irani Chai | Saleem | 5 | 4 | 3 | 4 |
| 2 | Finding a driver | Ride to Charminar | Raju | 5 | 3 | 1 | 3 |
| 3 | Colours and pairs | Bangles at Laad Bazaar | Lakshmi | 5 | 3 | 5 | 3 |
| 4 | On the city bus | Bus to Nampally | Ravi | 5 | 3 | 4 | 3 |
| 5 | At the station | The Train to Warangal | Kavitha | 5 | 3 | 2 | 3 |
| 6 | Making a meal your own | Biryani for One | Imran | 5 | 3 | 6 | 4 |
| 7 | Asking a favour | A Charminar Snapshot | Anitha | 5 | 2 | Side | — |
| 8 | Comparing sizes | A String of Pearls | Kareem | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Shopping list → Today’s menu

Cinema · A gift from Laad Bazaar · Story level 5

## Kannada · Bengaluru (kn)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | A morning coffee | Filter Coffee | Ramesh | 5 | 4 | 3 | 4 |
| 2 | Meter and drop-off | Auto to KR Market | Naveen | 5 | 3 | 1 | 3 |
| 3 | Buying flowers | Jasmine at the Market | Shobha | 5 | 3 | 5 | 3 |
| 4 | Getting off at the right stop | A Ride to Cubbon Park | Prakash | 5 | 3 | 4 | 3 |
| 5 | Reading station directions | A Metro Token | Divya | 5 | 3 | 2 | 3 |
| 6 | A self-service breakfast | Breakfast at a Darshini | Manju | 5 | 3 | 6 | 4 |
| 7 | A break in the park | A Shady Spot | Kavya | 5 | 2 | Side | — |
| 8 | Books for beginners | A Kannada Reader | Arun | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Market receipt → Today’s menu

Cinema · Flowers at first light · Story level 5

## Bengali · Kolkata (bn)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Tea at the stall | Tea in a Clay Cup | Bimal | 5 | 4 | 3 | 4 |
| 2 | At the taxi stand | A Yellow Taxi | Subhash | 5 | 3 | 1 | 3 |
| 3 | Shopping by weight | Shopping at Gariahat | Mita | 5 | 3 | 5 | 3 |
| 4 | Taking the bus | Across the City | Bappa | 5 | 3 | 4 | 3 |
| 5 | Street directions | Beside the Tram Tracks | Rina | 5 | 3 | 2 | 3 |
| 6 | Putting a meal together | A Bengali Lunch | Anil | 5 | 3 | 6 | 4 |
| 7 | Looking for a view | A View of the Bridge | Tuli | 5 | 2 | Side | — |
| 8 | Counting and packing | Sweets to Take Home | Gopal | 5 | 2 | Side | — |

Story route · Your First Taxi Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus timetable → Shopping list → Today’s menu

Cinema · A short walk for a book · Original unit 5

## Marathi · Mumbai (mr)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Tea by the roadside | A Cutting Chai | Ganesh | 5 | 4 | 3 | 4 |
| 2 | Choosing a destination | A Taxi to Dadar | Sachin | 5 | 3 | 1 | 3 |
| 3 | At the vegetable stall | A Bag of Vegetables | Sunita | 5 | 3 | 5 | 3 |
| 4 | Catching a city bus | The Red Bus | Manoj | 5 | 3 | 4 | 3 |
| 5 | On the suburban railway | The Slow Local | Aarti | 5 | 3 | 2 | 3 |
| 6 | Choosing your toppings | A Mumbai Snack | Prasad | 5 | 3 | 6 | 4 |
| 7 | An evening by the sea | A Sunset Seat | Nisha | 5 | 2 | Side | — |
| 8 | A polite favour | A Photo at the Gateway | Rahul | 5 | 2 | Side | — |

Story route · Your First Taxi Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus timetable → Shopping list → Today’s menu

Cinema · A change at Churchgate · Original unit 5

## Gujarati · Ahmedabad (gu)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | A cup of tea | Ginger in My Tea | Ketan | 5 | 4 | 3 | 4 |
| 2 | Arranging a ride | A Ride to Manek Chowk | Paresh | 5 | 3 | 1 | 3 |
| 3 | At the morning market | Fresh Tomatoes | Hina | 5 | 3 | 5 | 3 |
| 4 | Finding your stop | Bus to the River | Rakesh | 5 | 3 | 4 | 3 |
| 5 | Station directions | A Train to Vadodara | Jigna | 5 | 3 | 2 | 3 |
| 6 | At the dining table | Room for One More Rotli | Kishor | 5 | 3 | 6 | 4 |
| 7 | Turning the right way | A Walk by the Sabarmati | Riddhi | 5 | 2 | Side | — |
| 8 | Counting and colours | Colours for Uttarayan | Nilesh | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Shopping list → Today’s menu

Cinema · The ride to Manek Chowk · Story level 1

## Punjabi · Amritsar (pa)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | A polite request | Tea before the bazaar | Gurmeet | 5 | 4 | 3 | 4 |
| 2 | Taking an auto | Ride to the station | Harjit | 5 | 3 | 1 | 3 |
| 3 | Market quantities | Fresh tomatoes | Simran | 5 | 3 | 5 | 3 |
| 4 | Bus travel | The bus to the fort | Jaspreet | 5 | 3 | 4 | 3 |
| 5 | Finding a platform | Platform two | Navneet | 5 | 3 | 2 | 3 |
| 6 | At a dhaba | Kulcha for lunch | Baljit | 5 | 3 | 6 | 4 |
| 7 | Greetings and favours | A photo on the walk | Kiran | 5 | 2 | Side | — |
| 8 | Choosing a gift | A colourful gift | Manpreet | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Shopping list → Today’s menu

Cinema · A pause at the dhaba · Original unit 6

## Odia · Bhubaneswar (od)

| Unit | Path topic | Original dialogue | Speaker | Cards | Turns | Story level | Story turns |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Tea and requests | Tea in Old Town | Bapi | 5 | 4 | 3 | 4 |
| 2 | Getting a ride | A ride to the museum | Manoj | 5 | 3 | 1 | 3 |
| 3 | Market measures | Vegetables for lunch | Mita | 5 | 3 | 5 | 3 |
| 4 | On the bus | Bus to Puri | Rabi | 5 | 3 | 4 | 3 |
| 5 | Directions | Find your platform | Anita | 5 | 3 | 2 | 3 |
| 6 | Lunch orders | A cooling lunch | Prakash | 5 | 3 | 6 | 4 |
| 7 | Friendly introductions | Meet a neighbour | Jaya | 5 | 2 | Side | — |
| 8 | Choosing a gift | A painted keepsake | Arun | 5 | 2 | Side | — |

Story route · Your First Auto Ride → The Missing Order → Speak Like a Local → The Bus Ticket → The Local Market → A Day on Your Own

Documents · Order slip → Bus ticket → Market receipt → Today’s menu

Cinema · A cool lunch · Original unit 6
