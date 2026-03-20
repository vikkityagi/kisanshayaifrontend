import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import * as L from 'leaflet';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent {

  userInput: string = '';
  messages: any[] = [];
  suggestions: string[] = [];
  ghostSuggestions: string = '';
  showMap = false;
  map: any;
  selectedLat: number = 0;
  selectedLon: number = 0;
  chooseWord: string = '';


  selectedState = '';

  constructor(private http: HttpClient) { }

  sendMessage() {

    if (!this.userInput.trim()) return;

    const question = this.userInput.toLowerCase();

    const weatherKeywords = ['weather', 'barish', 'mausam', 'rain'];

    if (weatherKeywords.some(word => question.includes(word))) {

      // this.messages.push({
      //   sender: 'user',
      //   text: this.userInput,
      //   type: 'text'
      // });

      this.chooseWord = 'weather';

      this.showMap = true;

      this.messages.push({
        sender: 'bot',
        text: "📍 Map par location select kare",
        type: 'text',
      });

      // setTimeout(() => this.initMap(), 0);
      return;
    }


    // normal chat
    
    if (this.chooseWord == 'weather') {
      this.http.get<any>('http://127.0.0.1:8000/chat?query=' + `${this.chooseWord} ${this.userInput}`)
      .subscribe(res => {
        if (res.type === 'weather') {
          
          const location = res.location;
          
          // 👇 direct weather API call
          this.getWeatherByCity(location);
          
          this.chooseWord = '';
          
          return;
        }
        this.messages.push({
          sender: 'bot',
          text: res.answer,
          type: 'text'
        });
        
      });
    } else {
      this.messages.push({ sender: 'user', text: this.userInput, type: 'text' });
      
      this.http.get<any>('http://127.0.0.1:8000/chat?query=' + this.userInput)
        .subscribe(res => {

          this.messages.push({
            sender: 'bot',
            text: res.answer,
            type: 'text'
          });
        });
    }


    this.userInput = '';
  }

  formatMessage(text: string) {
    return text.replace(/\n/g, '<br>');
  }

  getSuggestions() {

    if (this.userInput.length < 2) {
      this.suggestions = [];
      this.ghostSuggestions = "";
      return;
    }

    this.http.get<any>(
      `http://localhost:8000/suggest?q=${this.userInput}`
    ).subscribe(res => {
      this.suggestions = res.suggestions

      if (this.suggestions && this.suggestions.length) {

        const first = this.suggestions[0];

        if (first.toLowerCase().startsWith(this.userInput.toLowerCase())) {

          this.ghostSuggestions = first;

        }

      }
    })

  }

  selectSuggestion(text: string) {

    this.userInput = text
    this.suggestions = []

  }

  handleKeyDown(event: KeyboardEvent) {

    if (event.key === "Tab" && this.ghostSuggestions) {

      event.preventDefault()

      this.userInput = this.ghostSuggestions.trim();

      this.ghostSuggestions = ""

    }
  }


  onStateChange() {
    this.initMap();
  }

  initMap() {

    if (this.map) {
      this.map.remove(); // reset old map
    }

    const stateData = this.stateBounds[this.selectedState];

    if (!stateData) return;

    this.map = L.map('map', {
      maxBounds: stateData.bounds,   // 👈 restrict area
      maxBoundsViscosity: 1.0        // 👈 hard restriction
    });

    this.map.fitBounds(stateData.bounds);

    L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    // 👇 click event
    this.map.on('click', (e: any) => {
      const lat = e.latlng.lat;
      const lon = e.latlng.lng;

      this.getLocationName(lat, lon);
    });

    setTimeout(() => {
      this.map.invalidateSize();
    }, 3000);
  }

  getWeather(lat: number, lon: number) {
    this.http.get(`http://localhost:8000/weather?lat=${lat}&lon=${lon}`)
      .subscribe((res: any) => {

        let msg = "🌦️ Weather Forecast:\n\n";

        res.daily.slice(0, 7).forEach((d: any, i: number) => {
          msg += `Day ${i + 1}: ${d.temp.day}°C | Rain: ${d.pop * 100}%\n`;
        });

        this.messages.push({
          sender: 'bot',
          text: msg,
          type: 'text'
        });

      });
  }

  getStateCoords(state: string) {
    const mapCoords: any = {
      "Uttar Pradesh": [26.8467, 80.9462],
      "Bihar": [25.0961, 85.3131]
    };

    return mapCoords[state] || [28.6, 77.2];
  }

  getLocationName(lat: number, lon: number) {
    this.http.get<any>(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
    ).subscribe(res => {

      const address = res.address;

      const district = address.county || address.state_district || '';
      const state = address.state || '';

      const locationName = `${district}, ${state}`;

      // 👇 input me show karo
      this.userInput = `📍 ${locationName}`;

      this.getWeatherByCity(district);

      this.showMap = false;

      this.chooseWord = '';



    });
    return this.userInput;

  }

  stateBounds: any = {
    "Uttar Pradesh": {
      center: [27.0, 80.5],
      bounds: [[23.5, 77.0], [30.5, 84.5]]
    },
    "Bihar": {
      center: [25.5, 85.5],
      bounds: [[24.0, 83.0], [27.5, 88.0]]
    }
  };

  center = { lat: 26.8467, lng: 80.9462 };
  markerPosition: any;

  onMapClick(event: any) {
    const lat = event.latLng?.lat();
    const lng = event.latLng?.lng();

    this.markerPosition = { lat, lng };

    console.log(lat, lng);
    this.selectedLat = lat!;
    this.selectedLon = lng!;

    // 👇 input me show karo
    this.getLocationName(lat!, lng!);
  }

  getWeatherByCity(city: string) {

    this.http.get(`http://localhost:8000/weather-by-city?city=${city}`)
      .subscribe((res: any) => {

        // const daily = res.daily;

        // let msg = `🌦️ ${city} ka 3 din ka mausam:\n\n`;

        // daily.slice(0, 3).forEach((d: any, i: number) => {
        // msg += `Day ${i + 1}: ${d.temp.day}°C | Rain: ${d.pop * 100}%\n`;
        // });

        const weatherData = this.formatWeatherData(res);

        this.messages.push({
          sender: 'bot',
          type: 'weather',
          city: res.city.name,
          data: weatherData
        });

      });
  }

  formatWeatherData(res: any) {

    const list = res.list;
    const daysMap: any = {};

    list.forEach((item: any) => {

      const date = item.dt_txt.split(" ")[0]; // YYYY-MM-DD

      if (!daysMap[date]) {
        daysMap[date] = {
          temp: item.main.temp,
          rain: Math.round(item.pop * 100),
          condition: item.weather[0].main,
          date: date
        };
      }

    });

    // convert to array and take first 3 days
    return Object.values(daysMap).slice(0, 3);
  }

}

