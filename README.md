# Il Mare dei Sogni

Avventura pirata multiplayer da browser per 1–5 amici, con personaggi e luoghi originali.

- Gioca: https://nickwashere1105-pixel.github.io/mare-dei-sogni/
- Uno crea la stanza, gli altri entrano con il codice di 5 lettere (o con il link copiato dal riquadro in alto a sinistra).
- Rete: ogni giocatore invia la sua posizione a tre server MQTT pubblici (public.cloud.shiftr.io, broker.hivemq.com, broker.emqx.io) sul canale della stanza. Funziona da qualsiasi rete; chiunque conosca il codice può vedere nomi e posizioni.
- Libreria `mqtt.min.js` (MQTT.js, licenza MIT in `mqtt-LICENSE.md`).
- Prova locale con più schede: apri `index.html?local` da un server locale.
