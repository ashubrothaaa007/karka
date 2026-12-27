# Play City Story in Chennai

[Play KARKA](https://karka-roan.vercel.app/) · [Gameplay screenshots](../README.md#gameplay-gallery) · [Test details](TESTING.md) · [Service status](INTEGRATIONS.md)

**Already see A Cup of Tea?** Finish or close the current conversation. Choose **Start City Story** or **Continue City Story** on the objective card, inside **Missions** or at the top of **Learning Path**. On a phone, open ☰ first. **Missions → Original route** restores your other checkpoint. Keep the same browser and URL to use the same local save.

**New player?** Enter a display name, choose **Let’s explore → Travel to Chennai → Start exploring**. Look at the upper right. You can see Mani’s stall straight ahead, but your first objective is **Your First Auto Ride**. Follow the marker with WASD or the joystick, or choose **Walk with Kili**. You can stop the walk or take control at any time. When you reach the marker, choose **Speak with Kumar**, press E or tap the nearby Talk control.

![The first Chennai objective and Walk with Kili](gameplay/chennai.png)

**Public release** · Use the scripted examples and offline reading paths. The optional speech, translation and document services are disabled. The release walkthroughs used provider simulations.

## Each conversation

In a separately provisioned online build, wait for the NPC to finish or press **Stop**. Use **Listen** or **Slow** for Bulbul playback. Select **Record**, allow microphone access, speak in the target language and press **Stop**. Review the editable Saaras transcript and choose **Send reply**. With voice enabled, Sarvam 105B provides feedback. KARKA scores intent and meaning out of 30, grammar out of 20, vocabulary out of 20, context out of 15, and naturalness and politeness out of 15.

Select **Try again** to revise, or **Continue conversation** after a successful answer. End with **Finish mission → Keep exploring**. The next objective appears on the city screen. **City Story — Level** counts missions. **Conversation — Turn** counts replies at the current NPC. Each language still has eight study units.

Editing a transcript or typing counts as text practice. **Use example** fills a draft only. **Retry voice practice** checks the gateway again if voice is unavailable. Scripted practice accepts authored alternatives without an AI score. Opening help, scanning, translating and writing a diary note cannot complete a turn.

## Six stops

### 1 · Your First Auto Ride

**Kumar · Chennai Auto Stand** asks “எங்க போகணும்?” Choose **Use example** or type your own request for a ride to the tea shop. Try “டீ கடைக்குக் கூட்டிட்டுப் போங்க.” Negotiate ₹150, ask how long the trip takes and agree to ride.

### 2 · The Missing Order

**Revathi · Chennai Central** shows the kiosk’s Tamil order slip. Choose **Use offline reading** and check the printed lines. Return with **Back to Revathi**. Ask for two teas, no sugar and a packet of biscuits in three replies. Completing the conversation saves the order.

### 3 · Speak Like a Local

**Mani · Mani’s Tea Stall** has the slip and asks how many teas to make. Choose **Recall order slip** if needed. Ask for two teas. When he asks about sugar, try “வேண்டாம் அண்ணா, ரெண்டுமே சர்க்கரை இல்லாம கொடுங்க.” Ask the total and pay ₹30. An incorrect drink count leaves the question open.

### 4 · The Bus Ticket

**Murugan · MTC Bus Stop** shows a ticket to Marina Beach via Triplicane, ₹15 for one passenger, departure 9:15. Read the printed ticket using the offline option. Return to Murugan, confirm the bus to Marina Beach, request one ticket and ask for a reminder at your stop.

### 5 · The Local Market

**Selvi · Mylapore Market** shows a shopping list. Choose **Useful phrases** for related examples. Ask the price per kilo, request half a kilo of tomatoes and add one bunch of coriander. If a reply misses the objective, read **Kili’s market tip**, select **Ask Kili** and **Try again**. After finishing, **Add a diary note** opens a separate, editable, ungraded note. **Save note** stores the text in this browser.

For optional online tools including Token Factory, Prism and Dictate, see the [integration inventory](INTEGRATIONS.md).

### 6 · A Day on Your Own

**Gopal · Gopal Tiffin Centre** presents the menu. **Scan menu** opens the reading and translation controls. Try answering before using **Reveal reply**. Request a masala dosa, ask for extra chutney, order coffee and ask how to get to the bus stop. Try “இங்கிருந்து பஸ் ஸ்டாப்புக்கு எப்படிப் போகணும்?” Listen to the directions. **Finish mission** shows the replies, vocabulary, rewards and suggestions for further practice.

A fresh six-stop journey earns **880 XP and 350 coins**. Each location pays once per city across both routes. A replay or an already rewarded stop gives practice without a second payout.

## Mobile walkthrough

Open the top-left menu to reach **Story Mode**. Use the joystick to follow the route or choose **Walk with Kili**. Tap the character prompt when you arrive. [Mobile screenshots](../README.md#gameplay-gallery)

## Across India

Each destination has four authored papers and its own [dialogue and clues](../supabase/functions/tea/storyData.ts). The prices, timetables and orders are fictional practice material. Local speakers still need to check phrasing, script, pronunciation guides, respectful forms, acceptable variants and regional details in all ten languages.

| Course | A detail to remember |
| --- | --- |
| Tamil · Chennai | Whether the crew wants sugar in either tea |
| Malayalam · Kochi | The fare to Fort Kochi and a fruit order on Broadway |
| Hindi · Delhi | An earlier grocery receipt and the choice of chutney |
| Telugu · Hyderabad | An Irani café order and a colour to find in Laad Bazaar |
| Kannada · Bengaluru | Coffee and the length of jasmine to request at KR Market |
| Bengali · Kolkata | A yellow taxi to Gariahat and green chillies for the shopping basket |
| Marathi · Mumbai | Cutting chai near Dadar and a bus to Churchgate |
| Gujarati · Ahmedabad | Which tomatoes to buy and how to ask for another flatbread |
| Punjabi · Amritsar | A stop at Gobindgarh Fort and sides with a hot kulcha |
| Odia · Bhubaneswar | The departure for Puri and the price of a repeat order in Unit 1 Market |
