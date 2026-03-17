import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';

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

  constructor(private http: HttpClient) { }

  sendMessage() {

    if (!this.userInput.trim()) return;

    const question = this.userInput;

    // this.getSuggestions(question)

    this.messages.push({
      sender: 'user',
      text: question
    });

    this.userInput = '';
    this.suggestions = [];
    this.ghostSuggestions = "";

    this.http.get<any>('http://127.0.0.1:8000/chat?query=' + question)
      .subscribe(res => {

        this.messages.push({
          sender: 'bot',
          text: res.answer
        });

        this.ghostSuggestions = "";

      });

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

}