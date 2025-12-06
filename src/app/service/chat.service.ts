import { HttpClient } from '@angular/common/http';
import { Injectable, NgZone } from '@angular/core'; // 1. ต้องมี NgZone
import SockJS from 'sockjs-client';
import * as Stomp from 'stompjs';
import { BehaviorSubject, Observable } from 'rxjs';

// Interface สำหรับ Response
export interface IChatResponse {
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private stompClient: any = null;
  private serverUrl = 'http://localhost:8080/socket';

  private messageSource = new BehaviorSubject<any[]>([]);
  public messages$ = this.messageSource.asObservable();

  public isConnected = false;

  // 2. Inject NgZone เข้ามาใน Constructor (สำคัญมาก!)
  constructor(private http: HttpClient, private ngZone: NgZone) {}

  public connect() {
    console.log('Service: Connecting...');
    const ws = new (SockJS as any)(this.serverUrl);
    this.stompClient = Stomp.over(ws);
    // this.stompClient.debug = null; // ปิด log รกๆ ได้

    this.stompClient.connect(
      {},
      (frame: any) => {
        console.log('Service: Connected');
        this.isConnected = true;

        this.stompClient.subscribe('/topic/global', (message: any) => {
          // 3. ✅ จุดที่แก้ปัญหา "ข้อความไม่เด้ง": ครอบด้วย ngZone.run
          this.ngZone.run(() => {
            if (message.body) {
              const parsedMessage = JSON.parse(message.body);
              const currentMessages = this.messageSource.getValue();
              this.messageSource.next([...currentMessages, parsedMessage]);
            }
          });
        });
      },
      (error: any) => {
        console.error('Service: STOMP Error', error);
        this.isConnected = false;
      }
    );
  }

  // รองรับการส่งชื่อ (sender) เพื่อแยกสีฟ้า/เทา
  postMessage(message: string, sender: string): Observable<IChatResponse> {
    let url = 'http://localhost:8080/chat/message';
    let body = {
      message: message,
      sender: sender,
    };
    return this.http.post<IChatResponse>(url, body);
  }

  public disconnect() {
    if (this.stompClient) {
      this.stompClient.disconnect(() => console.log('Service: Disconnected'));
    }
  }
}
