import type { Language } from '../../shared/types.ts';

export const TRANSLATIONS = {
  id: {
    brand: 'Unseen',
    nav: {
      howItWorks: 'Cara Kerja',
      miniGames: 'Mini-Game',
      safety: 'Keamanan',
      privacy: 'Privasi',
    },
    landing: {
      headlineTop: 'Dua orang asing.',
      headlineBottom: 'Satu obrolan.',
      subtitle:
        'Cari teman ngobrol tanpa identitas. tanpa akun, dan tanpa jejak, 100% anonim.',
      countryLabel: 'Negara otomatis',
      nearestLabel: 'Terdekat',
      nearestHintExact: 'Lokasi terdeteksi · Mencari pengguna lokal & terdekat',
      nearestHintCountry: 'Prioritas lokal & terdekat · Berdasarkan lokasi IP',
      nearestOffHint: 'Acak ke seluruh negara',
      startChat: 'Mulai Obrolan',
      createTestRoom: 'Buat tautan ruang uji 2 tab',
      online: 'online',
      activeChats: 'obrolan berlangsung',
      textOnly: 'Teks saja',
      footerNote: 'Terenkripsi end-to-end dengan pemecah kebekuan, mini-game, dan filter pesan awal',
      light: 'Terang',
      dark: 'Gelap',
      infoTabs: {
        'cara-kerja': {
          tabLabel: 'Cara Kerja',
          title: 'Cara Kerja Unseen',
          subtitle: 'Masuk dalam satu klik, langsung terhubung acak dengan orang asing di seluruh dunia.',
          points: [
            {
              heading: 'Tanpa akun dan profil',
              body: 'Tidak perlu email, kata sandi, atau foto. Pencarian default terhubung acak ke seluruh negara, atau aktifkan Terdekat untuk memprioritaskan pengguna lokal.',
            },
            {
              heading: 'Pertanyaan pembuka otomatis',
              body: 'Setiap sesi langsung dimulai dengan satu pertanyaan acak agar obrolan tidak berhenti di kata halo.',
            },
            {
              heading: 'Lewati & cari baru otomatis',
              body: 'Klik Lewati atau tekan tombol Esc sekali untuk langsung mencari teman bicara baru tanpa konfirmasi.',
            },
          ],
        },
        'mini-game': {
          tabLabel: 'Mini-Game',
          title: 'Mini-Game & Topik di Dalam Chat',
          subtitle: 'Mainkan langsung di atas kolom pesan tanpa meninggalkan percakapan.',
          points: [
            {
              heading: 'Tic-Tac-Toe & Connect 4',
              body: 'Permainan papan giliran bergantian secara real-time dengan langkah terenkripsi dan deteksi kemenangan otomatis.',
            },
            {
              heading: 'Batu Gunting Kertas (Best of 3)',
              body: 'Pilihan masing-masing tetap tersembunyi dan terenkripsi sampai kedua pemain mengunci langkahnya.',
            },
            {
              heading: 'Kartu Pertanyaan, Would You Rather & Hot Take',
              body: 'Kirim kartu topik acak atau bereaksi dengan stiker, emoji, dan GIF bawaan kapan pun butuh suasana baru.',
            },
          ],
        },
        keamanan: {
          tabLabel: 'Keamanan',
          title: 'Keamanan & Filter Otomatis',
          subtitle: 'Dirancang khusus untuk mencegah spam dan menjaga kenyamanan percakapan.',
          points: [
            {
              heading: 'Tanpa kamera atau unggah file mentah',
              body: 'Hanya mendukung teks serta stiker, emoji, dan GIF bawaan—tanpa video, rekaman suara, atau unggahan gambar mentah.',
            },
            {
              heading: 'Penyaring 5 pesan pertama',
              body: 'Tautan eksternal, email, nomor telepon, dan @username diblokir otomatis pada lima pesan awal guna menangkal spam dan bot.',
            },
            {
              heading: 'Lewati & putus sesi seketika',
              body: 'Keluar dari obrolan kapan saja dengan satu klik Lewati atau tombol Esc untuk langsung memutus percakapan.',
            },
          ],
        },
        privasi: {
          tabLabel: 'Privasi',
          title: 'Enkripsi & Privasi Tanpa Jejak',
          subtitle: 'Percakapanmu terenkripsi penuh dan hanya hidup selama sesi berlangsung.',
          points: [
            {
              heading: 'Enkripsi end-to-end (ECDH P-256 & AES-GCM)',
              body: 'Begitu obrolan dimulai, kedua browser bertukar kunci sementara untuk mengenkripsi semua pesan, stiker, GIF, dan mini-game secara langsung.',
            },
            {
              heading: 'Nol penyimpanan & tanpa jejak',
              body: 'Tidak ada database riwayat pesan. Semua percakapan langsung lenyap saat kamu melewati obrolan atau menutup tab.',
            },
            {
              heading: '100% anonim tanpa identitas',
              body: 'Tidak ada profil, pelacakan identitas, atau riwayat percakapan yang dikaitkan dengan dirimu.',
            },
          ],
        },
      },
    },
    chat: {
      backHome: 'Kembali ke beranda',
      searchingHeader: 'Mencari teman bicara',
      swapSocials: 'Tukar Sosmed',
      socialsOpen: 'Sosmed Terbuka',
      partnerAskedSwap: 'Lawan Ajak Tukar!',
      waitingPartner: 'Menunggu Lawan',
      socialsShort: 'Sosmed',
      report: 'Laporkan',
      skip: 'Lewati',
      confirmSkip: 'Yakin Lewati?',
      waitingInviteTitle: 'Menunggu lawan di ruang undangan',
      waitingQueueTitle: 'Mencari teman bicara...',
      waitingInviteDesc:
        'Bagikan tautan ruang ini atau buka di tab browser kedua untuk langsung terhubung.',
      waitingQueueDesc: (_country: string, nearest: boolean) =>
        nearest
          ? 'Lagi nyariin warga lokal terdekat yang masih melek buat diajak ngobrol'
          : 'Melempar jaring ke seluruh semesta internet demi menemukan satu jiwa online yang sama-sama lagi gabut.',
      waitingGlobalDesc:
        'Melempar jaring ke seluruh semesta internet demi menemukan satu jiwa online yang sama-sama lagi gabut.',
      sameCountry: 'Negara sama',
      approxKm: (km: number) => `~${km} km`,
      wsConnecting: 'Menghubungkan...',
      queueStatus: (online: number, queue: number) =>
        `${online} orang online · ${queue} dalam antrean`,
      copyLink: 'Salin Tautan Ruang',
      copiedLink: 'Tautan Tersalin',
      openSecondTab: 'Buka Tab Ke-2',
      cancelSearch: 'Batalkan Pencarian',
      typing: 'Orang asing sedang mengetik...',
      autoSearchSelf: 'Obrolan dilewati · Mencari teman bicara baru...',
      autoSearchSkipped: 'Orang asing melewati obrolan · Mencari teman baru...',
      autoSearchDisconnected: 'Orang asing terputus · Mencari teman baru...',
      searchingPlaceholder: 'Mencari teman bicara...',
      endedSelf: 'Kamu mengakhiri obrolan ini.',
      endedDisconnected: 'Orang asing terputus dari obrolan.',
      endedSkipped: 'Orang asing melewati obrolan ini.',
      ephemeralNote: 'Isi obrolan ini tidak disimpan secara permanen di server.',
      findNew: 'Cari Orang Baru',
      returnHome: 'Kembali ke Beranda',
      summary: {
        title: 'Ringkasan Obrolan',
        dismiss: 'Tutup ringkasan',
        reasons: {
          self_skipped: 'Kamu melewati obrolan ini',
          skipped: 'Orang asing melewati obrolan',
          disconnected: 'Orang asing terputus',
          reported: 'Obrolan dilaporkan & diakhiri',
        },
        durationLabel: 'Durasi',
        messagesLabel: 'Pesan',
        gamesLabel: 'Game',
        sentReceived: (mine: number, theirs: number) => `${mine} dikirim · ${theirs} diterima`,
        formatDuration: (secs: number) => {
          const safe = Math.max(0, Math.round(secs));
          const h = Math.floor(safe / 3600);
          const m = Math.floor((safe % 3600) / 60);
          const s = safe % 60;
          if (h > 0) return m > 0 ? `${h}j ${m}m` : `${h}j`;
          if (m > 0) return s > 0 ? `${m}m ${s}d` : `${m}m`;
          return `${s} dtk`;
        },
        unknownCountry: 'Lokasi anonim',
      },
      inputPlaceholder: 'Ketik pesan...',
      send: 'Kirim',
      stickersButton: 'Stiker',
      stickerPickerTitle: 'Kirim Stiker',
      mediaTabs: {
        sticker: 'Stiker',
        emoji: 'Emot',
        gif: 'GIF',
      },
      gifSearchPlaceholder: 'Cari GIF (mis. ketawa, kaget, love)...',
      gifEmpty: 'GIF tidak ditemukan.',
      promptLabels: {
        icebreaker: 'Pertanyaan Pembuka',
        would_you_rather: 'Would You Rather',
        hot_takes: 'Hot Take',
      },
      tray: {
        tictactoe: 'Tic-Tac-Toe',
        connect4: 'Connect 4',
        rps: 'Batu Gunting Kertas',
        icebreaker: 'Pertanyaan',
        wyr: 'Would You Rather',
        hotTakes: 'Hot Take',
      },
      socialModal: {
        title: 'Tukar Sosial Media',
        desc: 'Akunmu hanya akan dibuka jika orang asing di sesi ini juga menyetujui dan mengisi akunnya. Jika ditolak, identitasmu tetap rahasia.',
        partnerAccount: 'Akun lawan:',
        myAccount: 'Akun kamu:',
        platform: 'Platform',
        handleLabel: 'Username / Handle',
        handlePlaceholder: 'contoh: @usernamekamu',
        cancel: 'Batal',
        update: 'Perbarui Akun',
        submit: 'Kirim Persetujuan',
      },
      reportModal: {
        title: 'Laporkan & Akhiri Obrolan',
        desc: 'Laporan akan langsung memutus sesi ini dan memberi penangguhan sementara bagi pelaku spam.',
        reasons: [
          'Spam atau promosi tautan',
          'Bahasa kasar atau pelecehan',
          'Memaksa meminta kontak pribadi',
          'Perilaku bot atau mengganggu',
        ],
        cancel: 'Batal',
        submit: 'Kirim Laporan',
      },
      socialsRevealTitle: 'Sosial Media Terbuka Bersama',
      e2eeShort: 'Terenkripsi E2E',
      e2eeNotice: (code?: string | null) =>
        code
          ? `Pesan di obrolan ini terenkripsi end-to-end (ECDH P-256 · ${code}).`
          : 'Pesan di obrolan ini terenkripsi end-to-end.',
      banTitle: 'Akses Ditangguhkan Sementara',
      banRemaining: (mins: number) => `Sisa waktu: sekitar ${mins} menit`,
    },
    games: {
      titles: {
        tictactoe: 'Tic-Tac-Toe',
        connect4: 'Connect 4',
        rps: 'Batu Gunting Kertas (Best of 3)',
      },
      you: 'Kamu',
      rematch: 'Ulang',
      playAgain: 'Main Lagi',
      newRound: 'Main Ronde Baru',
      newMatch: 'Main Pertandingan Baru',
      tttDraw: 'Hasil seri',
      tttWin: 'Kamu menang!',
      tttLose: 'Orang asing menang',
      tttYourTurn: 'Giliran kamu jalan',
      tttWaitTurn: 'Menunggu giliran lawan',
      c4Red: 'Hitam / Putih',
      c4Yellow: 'Biru Kobalt',
      c4Piece: 'Bidak kamu',
      c4Draw: 'Papan penuh — Seri',
      c4Win: 'Kamu menang 4-segaris!',
      c4Lose: 'Orang asing menang 4-segaris',
      c4YourTurn: 'Giliran kamu menjatuhkan koin',
      c4WaitTurn: 'Menunggu lawan menjatuhkan koin',
      rpsScore: (round: number, my: number, partner: number) =>
        `Ronde ${round} · Skor Kamu ${my} – ${partner} Lawan`,
      rpsPrevRound: (mine: string, theirs: string) =>
        `Ronde sebelumnya: Kamu pilih ${mine} · Lawan pilih ${theirs}`,
      rpsRoundWin: 'Kamu Menang Ronde',
      rpsRoundLose: 'Lawan Menang Ronde',
      rpsRoundDraw: 'Seri',
      rpsMatchWin: 'Kamu memenangkan pertandingan Best of 3!',
      rpsMatchLose: 'Orang asing memenangkan pertandingan ini.',
      rpsWaitReveal: 'Membuka pilihan...',
      rpsYouPicked: (choice: string) => `Kamu memilih ${choice} — menunggu orang asing memilih.`,
      rpsPartnerReady: 'Orang asing sudah memilih! Giliran kamu memilih.',
      rpsPickPrompt: 'Pilih secara rahasia. Pilihan dibuka bersamaan.',
      rpsChoices: {
        rock: 'Batu',
        paper: 'Kertas',
        scissors: 'Gunting',
      },
    },
  },
  en: {
    brand: 'Unseen',
    nav: {
      howItWorks: 'How It Works',
      miniGames: 'Mini-Games',
      safety: 'Safety',
      privacy: 'Privacy',
    },
    landing: {
      headlineTop: 'Two strangers.',
      headlineBottom: 'One chat.',
      subtitle:
        'Find someone to chat with without an identity. No accounts, no trace, 100% anonymous.',
      countryLabel: 'Automatic country',
      nearestLabel: 'Nearest',
      nearestHintExact: 'Location active · Matching local & nearest users first',
      nearestHintCountry: 'Local & nearest priority · Based on IP location',
      nearestOffHint: 'Random match worldwide',
      startChat: 'Start Chatting',
      createTestRoom: 'Create 2-tab test room link',
      online: 'online',
      activeChats: 'active chats',
      textOnly: 'Text only',
      footerNote: 'End-to-end encrypted with icebreakers, mini-games, and early message safety filter',
      light: 'Light',
      dark: 'Dark',
      infoTabs: {
        'cara-kerja': {
          tabLabel: 'How It Works',
          title: 'How Unseen Works',
          subtitle: 'Jump in with one click and match randomly with a stranger anywhere in the world.',
          points: [
            {
              heading: 'No accounts or profiles',
              body: 'No email, password, or photo needed. Matches connect globally at random by default, or toggle Nearest to prioritize local and nearby users first.',
            },
            {
              heading: 'Shared opening question',
              body: 'Every match starts with a random question for both of you so conversations move beyond a plain hello.',
            },
            {
              heading: 'Instant skip & auto-match',
              body: 'Click Skip or press Esc once to leave immediately and automatically search for someone new.',
            },
          ],
        },
        'mini-game': {
          tabLabel: 'Mini-Games',
          title: 'In-Chat Mini-Games & Prompts',
          subtitle: 'Play directly above the message box without leaving the chat.',
          points: [
            {
              heading: 'Tic-Tac-Toe & Connect 4',
              body: 'Real-time turn-based board games with encrypted moves and automatic win detection.',
            },
            {
              heading: 'Rock Paper Scissors (Best of 3)',
              body: 'Both choices stay hidden and encrypted until both players lock in their move.',
            },
            {
              heading: 'Questions, Would You Rather & Hot Takes',
              body: 'Drop a fresh prompt card or react with built-in stickers, emojis, and GIFs whenever you want a new vibe.',
            },
          ],
        },
        keamanan: {
          tabLabel: 'Safety',
          title: 'Safety & Automated Filtering',
          subtitle: 'Designed to deter spam bots and keep every conversation comfortable.',
          points: [
            {
              heading: 'No cameras or raw file uploads',
              body: 'Supports text plus built-in stickers, emojis, and GIFs only—no video, voice notes, or unsolicited image uploads.',
            },
            {
              heading: 'First 5 messages filter',
              body: 'External links, emails, phone numbers, and @handles are blocked in your opening 5 messages to stop spam.',
            },
            {
              heading: 'Instant skip & disconnect',
              body: 'Leave any conversation immediately with one click on Skip or by pressing Esc to end the session right away.',
            },
          ],
        },
        privasi: {
          tabLabel: 'Privacy',
          title: 'Encrypted & Zero-Trace Privacy',
          subtitle: 'Your chats are fully encrypted and exist only while the session is active.',
          points: [
            {
              heading: 'End-to-end encryption (ECDH P-256 & AES-GCM)',
              body: 'Once matched, both browsers exchange fresh ephemeral keys to encrypt all messages, stickers, GIFs, and game moves end to end.',
            },
            {
              heading: 'Zero storage & no trace',
              body: 'There is no message history database. Everything vanishes the moment either person skips or closes the tab.',
            },
            {
              heading: '100% anonymous, no identity',
              body: 'No profiles, identity tracking, or conversation logs are ever tied to you.',
            },
          ],
        },
      },
    },
    chat: {
      backHome: 'Back to home',
      searchingHeader: 'Finding a stranger',
      swapSocials: 'Swap Socials',
      socialsOpen: 'Socials Revealed',
      partnerAskedSwap: 'Partner Wants to Swap!',
      waitingPartner: 'Waiting for Partner',
      socialsShort: 'Socials',
      report: 'Report',
      skip: 'Skip',
      confirmSkip: 'Confirm Skip?',
      waitingInviteTitle: 'Waiting in invite room',
      waitingQueueTitle: 'Looking for someone...',
      waitingInviteDesc:
        'Share this room link or open it in a second browser tab to connect immediately.',
      waitingQueueDesc: (_country: string, nearest: boolean) =>
        nearest
          ? 'Looking for locals nearby who are still wide awake to chat with.'
          : "Casting a net across the whole internet universe to find one online soul who's just as bored.",
      waitingGlobalDesc:
        "Casting a net across the whole internet universe to find one online soul who's just as bored.",
      sameCountry: 'Same country',
      approxKm: (km: number) => `~${km} km`,
      wsConnecting: 'Connecting...',
      queueStatus: (online: number, queue: number) =>
        `${online} online · ${queue} waiting`,
      copyLink: 'Copy Room Link',
      copiedLink: 'Link Copied',
      openSecondTab: 'Open 2nd Tab',
      cancelSearch: 'Cancel Search',
      typing: 'Stranger is typing...',
      autoSearchSelf: 'Chat skipped · Finding someone new...',
      autoSearchSkipped: 'Stranger skipped · Finding someone new...',
      autoSearchDisconnected: 'Stranger disconnected · Finding someone new...',
      searchingPlaceholder: 'Looking for someone...',
      endedSelf: 'You ended this chat.',
      endedDisconnected: 'Stranger disconnected from the chat.',
      endedSkipped: 'Stranger skipped this chat.',
      ephemeralNote: 'This conversation is not saved permanently on the server.',
      findNew: 'Find New Stranger',
      returnHome: 'Back to Home',
      summary: {
        title: 'Session Summary',
        dismiss: 'Dismiss summary',
        reasons: {
          self_skipped: 'You skipped this chat',
          skipped: 'Stranger skipped this chat',
          disconnected: 'Stranger disconnected',
          reported: 'Chat reported & ended',
        },
        durationLabel: 'Duration',
        messagesLabel: 'Messages',
        gamesLabel: 'Games',
        sentReceived: (mine: number, theirs: number) => `${mine} sent · ${theirs} received`,
        formatDuration: (secs: number) => {
          const safe = Math.max(0, Math.round(secs));
          const h = Math.floor(safe / 3600);
          const m = Math.floor((safe % 3600) / 60);
          const s = safe % 60;
          if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
          if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
          return `${s}s`;
        },
        unknownCountry: 'Anonymous',
      },
      inputPlaceholder: 'Type a message...',
      send: 'Send',
      stickersButton: 'Stickers',
      stickerPickerTitle: 'Send Sticker',
      mediaTabs: {
        sticker: 'Stickers',
        emoji: 'Emoji',
        gif: 'GIF',
      },
      gifSearchPlaceholder: 'Search GIFs (e.g. laugh, wow, love)...',
      gifEmpty: 'No GIFs found.',
      promptLabels: {
        icebreaker: 'Opening Question',
        would_you_rather: 'Would You Rather',
        hot_takes: 'Hot Take',
      },
      tray: {
        tictactoe: 'Tic-Tac-Toe',
        connect4: 'Connect 4',
        rps: 'Rock Paper Scissors',
        icebreaker: 'Question',
        wyr: 'Would You Rather',
        hotTakes: 'Hot Take',
      },
      socialModal: {
        title: 'Swap Socials',
        desc: 'Your handle will only be shared if the stranger also agrees and submits theirs. If they decline, yours stays private.',
        partnerAccount: 'Partner handle:',
        myAccount: 'Your handle:',
        platform: 'Platform',
        handleLabel: 'Username / Handle',
        handlePlaceholder: 'e.g. @yourusername',
        cancel: 'Cancel',
        update: 'Update Handle',
        submit: 'Submit Opt-In',
      },
      reportModal: {
        title: 'Report & End Chat',
        desc: 'Submitting a report immediately ends this session and issues a temporary cooldown to spammers.',
        reasons: [
          'Spam or link promotion',
          'Harassment or abusive language',
          'Pushing for personal contact info',
          'Bot-like or disruptive behavior',
        ],
        cancel: 'Cancel',
        submit: 'Submit Report',
      },
      socialsRevealTitle: 'Socials Mutually Revealed',
      e2eeShort: 'E2E Encrypted',
      e2eeNotice: (code?: string | null) =>
        code
          ? `Messages in this chat are end-to-end encrypted (ECDH P-256 · ${code}).`
          : 'Messages in this chat are end-to-end encrypted.',
      banTitle: 'Access Temporarily Suspended',
      banRemaining: (mins: number) => `Time remaining: about ${mins} minutes`,
    },
    games: {
      titles: {
        tictactoe: 'Tic-Tac-Toe',
        connect4: 'Connect 4',
        rps: 'Rock Paper Scissors (Best of 3)',
      },
      you: 'You',
      rematch: 'Reset',
      playAgain: 'Play Again',
      newRound: 'Play New Round',
      newMatch: 'Play New Match',
      tttDraw: 'Draw game',
      tttWin: 'You win!',
      tttLose: 'Stranger wins',
      tttYourTurn: 'Your turn',
      tttWaitTurn: 'Waiting for stranger',
      c4Red: 'Monochrome',
      c4Yellow: 'Cobalt Blue',
      c4Piece: 'Your disc',
      c4Draw: 'Board full — Draw',
      c4Win: 'You connected 4!',
      c4Lose: 'Stranger connected 4',
      c4YourTurn: 'Your turn to drop a disc',
      c4WaitTurn: 'Waiting for stranger to drop',
      rpsScore: (round: number, my: number, partner: number) =>
        `Round ${round} · You ${my} – ${partner} Stranger`,
      rpsPrevRound: (mine: string, theirs: string) =>
        `Previous round: You picked ${mine} · Stranger picked ${theirs}`,
      rpsRoundWin: 'You Won Round',
      rpsRoundLose: 'Stranger Won Round',
      rpsRoundDraw: 'Draw',
      rpsMatchWin: 'You won the Best of 3 match!',
      rpsMatchLose: 'Stranger won this match.',
      rpsWaitReveal: 'Revealing choices...',
      rpsYouPicked: (choice: string) => `You picked ${choice} — waiting for stranger.`,
      rpsPartnerReady: 'Stranger locked in! Your turn to pick.',
      rpsPickPrompt: 'Pick secretly. Both choices reveal together.',
      rpsChoices: {
        rock: 'Rock',
        paper: 'Paper',
        scissors: 'Scissors',
      },
    },
  },
} as const;

export function getCopy(lang: Language) {
  return TRANSLATIONS[lang];
}
