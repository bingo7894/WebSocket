import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core'; // 1. Import ChangeDetectorRef
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ChatService } from '../service/chat.service';

@Component({
  standalone: true,
  selector: 'app-chat',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './chat.html',
  styleUrl: './chat.scss',
})
export class Chat implements OnInit, OnDestroy {
  chatFormGroup: FormGroup = new FormGroup({
    message: new FormControl('', Validators.required),
  });

  currentUser: string = 'User_' + Math.floor(Math.random() * 1000);
  messages: any[] = [];

  // 2. Inject ChangeDetectorRef เข้ามา
  constructor(public chatService: ChatService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.chatService.connect();

    // 3. แก้ไขส่วน Subscribe
    this.chatService.messages$.subscribe((msgs) => {
      this.messages = msgs;

      // *** คำสั่งศักดิ์สิทธิ์: บังคับอัปเดตหน้าจอทันที ***
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
  }

  onSubmit() {
    if (this.chatFormGroup.invalid) return;
    const msgContent = this.chatFormGroup.value.message;

    this.chatService.postMessage(msgContent, this.currentUser).subscribe({
      next: (response) => {
        console.log('Post success:', response);
        this.chatFormGroup.reset();
      },
      error: (err) => {
        console.error('Post failed:', err);
      },
    });
  }
}
