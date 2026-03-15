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

  constructor(private http: HttpClient) { }

  sendMessage() {

    if (!this.userInput.trim()) return;

    const question = this.userInput;

    this.messages.push({
      sender: 'user',
      text: question
    });

    this.userInput = '';

    this.http.get<any>('http://127.0.0.1:8000/chat?query=' + question)
      .subscribe(res => {

        this.messages.push({
          sender: 'bot',
          text: res.answer
        });

      });

  }

  formatMessage(text: string) {
    return text.replace(/\n/g, '<br>');
  }

}