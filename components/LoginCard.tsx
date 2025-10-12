// components/LoginCard.tsx
"use client";

import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";
import { useState, Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { X } from "lucide-react";

export default function LoginCard() {
  const router = useRouter();
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <div className="w-full space-y-6">
      {/* Google Login */}
      <div className="space-y-4">
        <button
          onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
          className="w-full h-12 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium tracking-wide transition-colors hover:bg-slate-800 dark:hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600"
        >
          <div className="flex items-center justify-center gap-3">
            <FcGoogle className="h-6 w-6" />
            <span className="font-medium tracking-wide">Lanjutkan dengan Google</span>
          </div>
        </button>

        <p className="text-sm text-slate-600 dark:text-slate-400 text-center font-medium tracking-wide">
          Dengan masuk, akun akan otomatis dibuat jika belum terdaftar
        </p>
      </div>

      {/* Terms and Privacy */}
      <div className="text-center">
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Dengan melanjutkan, Anda menyetujui
          {" "}
          <button 
            onClick={() => setShowTerms(true)}
            className="text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2"
          >
            Syarat Layanan
          </button>
          {" "}dan{" "}
          <button 
            onClick={() => setShowPrivacy(true)}
            className="text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2"
          >
            Kebijakan Privasi
          </button> kami.
        </p>
      </div>

      {/* Terms of Service Modal */}
      <Transition appear show={showTerms} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setShowTerms(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <Dialog.Title className="text-2xl font-bold text-slate-900 dark:text-white">
                      Syarat Layanan
                    </Dialog.Title>
                    <button
                      onClick={() => setShowTerms(false)}
                      className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <X className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                    </button>
                  </div>

                  <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 max-h-[60vh] overflow-y-auto pr-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Terakhir diperbarui: 12 Oktober 2025
                    </p>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">1. Penerimaan Syarat</h3>
                      <p>
                        Dengan mengakses dan menggunakan platform NEXTSTEP, Anda menyetujui untuk terikat oleh syarat dan ketentuan layanan ini. Jika Anda tidak menyetujui syarat-syarat ini, harap tidak menggunakan layanan kami.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">2. Layanan yang Disediakan</h3>
                      <p>
                        NEXTSTEP menyediakan platform pembelajaran berbasis AI yang membantu pengguna membuat roadmap belajar personal, mengakses materi pembelajaran, berinteraksi dengan asisten AI, dan mengikuti kuis interaktif untuk meningkatkan pemahaman.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">3. Akun Pengguna</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Anda bertanggung jawab untuk menjaga kerahasiaan akun Anda</li>
                        <li>Anda bertanggung jawab atas semua aktivitas yang terjadi di bawah akun Anda</li>
                        <li>Anda setuju untuk memberikan informasi yang akurat dan terkini</li>
                        <li>Satu akun hanya untuk satu pengguna - berbagi akun tidak diperbolehkan</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">4. Penggunaan yang Dapat Diterima</h3>
                      <p className="mb-2">Anda setuju untuk TIDAK:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Menggunakan layanan untuk tujuan yang melanggar hukum</li>
                        <li>Mengirim spam atau konten berbahaya</li>
                        <li>Mencoba mengakses sistem atau data pengguna lain secara tidak sah</li>
                        <li>Menggunakan bot atau automasi yang tidak diizinkan</li>
                        <li>Menyalin atau mendistribusikan konten tanpa izin</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">5. Konten Pengguna</h3>
                      <p>
                        Anda mempertahankan hak atas konten yang Anda buat. Dengan mengunggah konten, Anda memberikan NEXTSTEP lisensi untuk menggunakan, menyimpan, dan menampilkan konten tersebut untuk menyediakan layanan kepada Anda.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">6. Hak Kekayaan Intelektual</h3>
                      <p>
                        Semua materi, fitur, dan fungsionalitas platform NEXTSTEP adalah dan akan tetap menjadi properti eksklusif NEXTSTEP dan pemberi lisensinya. Anda tidak diperbolehkan untuk mereproduksi, mendistribusikan, atau membuat karya turunan tanpa izin tertulis.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">7. Pembatasan Tanggung Jawab</h3>
                      <p>
                        NEXTSTEP disediakan "sebagaimana adanya" tanpa jaminan apapun. Kami tidak bertanggung jawab atas kerugian langsung, tidak langsung, insidental, atau konsekuensial yang timbul dari penggunaan atau ketidakmampuan menggunakan layanan.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">8. Perubahan Layanan</h3>
                      <p>
                        Kami berhak untuk memodifikasi atau menghentikan layanan (atau bagian darinya) sewaktu-waktu dengan atau tanpa pemberitahuan. Kami tidak bertanggung jawab kepada Anda atau pihak ketiga atas modifikasi, penghentian sementara, atau penghentian permanen layanan.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">9. Pemutusan Akun</h3>
                      <p>
                        Kami dapat menangguhkan atau mengakhiri akses Anda ke layanan jika kami percaya bahwa Anda telah melanggar syarat layanan ini atau terlibat dalam perilaku yang merugikan pengguna lain atau platform.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">10. Hukum yang Berlaku</h3>
                      <p>
                        Syarat layanan ini diatur oleh dan ditafsirkan sesuai dengan hukum Republik Indonesia. Setiap perselisihan akan diselesaikan melalui pengadilan yang berwenang di Indonesia.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">11. Kontak</h3>
                      <p>
                        Jika Anda memiliki pertanyaan tentang Syarat Layanan ini, silakan hubungi kami melalui fitur bantuan di platform atau email support@nextstep.com
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setShowTerms(false)}
                      className="px-6 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
                    >
                      Tutup
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* Privacy Policy Modal */}
      <Transition appear show={showPrivacy} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setShowPrivacy(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <Dialog.Title className="text-2xl font-bold text-slate-900 dark:text-white">
                      Kebijakan Privasi
                    </Dialog.Title>
                    <button
                      onClick={() => setShowPrivacy(false)}
                      className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <X className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                    </button>
                  </div>

                  <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 max-h-[60vh] overflow-y-auto pr-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Terakhir diperbarui: 12 Oktober 2025
                    </p>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">1. Informasi yang Kami Kumpulkan</h3>
                      <p className="mb-2">Kami mengumpulkan informasi berikut:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>Informasi Akun:</strong> Nama, email, dan foto profil dari Google OAuth</li>
                        <li><strong>Informasi Pembelajaran:</strong> Roadmap yang dibuat, progres belajar, hasil kuis, dan preferensi topik</li>
                        <li><strong>Interaksi AI:</strong> Pertanyaan dan percakapan dengan asisten AI untuk meningkatkan layanan</li>
                        <li><strong>Data Teknis:</strong> Alamat IP, jenis browser, perangkat, dan informasi log untuk keamanan dan analitik</li>
                        <li><strong>Cookie:</strong> Untuk menjaga sesi login dan preferensi pengguna</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">2. Bagaimana Kami Menggunakan Informasi</h3>
                      <p className="mb-2">Informasi yang dikumpulkan digunakan untuk:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Menyediakan, mengoperasikan, dan memelihara platform NEXTSTEP</li>
                        <li>Personalisasi pengalaman belajar Anda dengan rekomendasi yang relevan</li>
                        <li>Meningkatkan, mengembangkan, dan mengoptimalkan layanan kami</li>
                        <li>Berkomunikasi dengan Anda tentang pembaruan, fitur baru, atau dukungan</li>
                        <li>Memantau dan menganalisis tren penggunaan untuk meningkatkan platform</li>
                        <li>Mendeteksi, mencegah, dan mengatasi masalah teknis atau keamanan</li>
                        <li>Melatih dan meningkatkan model AI kami</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">3. Berbagi Informasi</h3>
                      <p className="mb-2">Kami TIDAK menjual data pribadi Anda. Kami hanya membagikan informasi dalam situasi berikut:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>Penyedia Layanan:</strong> Dengan pihak ketiga yang membantu operasional (hosting, analytics, AI providers) di bawah perjanjian kerahasiaan</li>
                        <li><strong>Kepatuhan Hukum:</strong> Jika diwajibkan oleh hukum atau untuk melindungi hak kami</li>
                        <li><strong>Persetujuan Anda:</strong> Dengan izin eksplisit Anda untuk tujuan tertentu</li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">4. Keamanan Data</h3>
                      <p>
                        Kami menerapkan langkah-langkah keamanan teknis dan organisasi yang sesuai untuk melindungi informasi pribadi Anda dari akses tidak sah, kehilangan, atau penyalahgunaan. Ini termasuk enkripsi data, kontrol akses, dan audit keamanan berkala.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">5. Penyimpanan Data</h3>
                      <p>
                        Kami menyimpan informasi pribadi Anda selama akun Anda aktif atau selama diperlukan untuk menyediakan layanan. Anda dapat meminta penghapusan data Anda kapan saja, dan kami akan menghapusnya dalam waktu 30 hari, kecuali diwajibkan oleh hukum untuk menyimpannya lebih lama.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">6. Hak Pengguna</h3>
                      <p className="mb-2">Anda memiliki hak untuk:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>Akses:</strong> Meminta salinan data pribadi yang kami simpan tentang Anda</li>
                        <li><strong>Koreksi:</strong> Memperbarui atau memperbaiki informasi yang tidak akurat</li>
                        <li><strong>Penghapusan:</strong> Meminta penghapusan data pribadi Anda</li>
                        <li><strong>Pembatasan:</strong> Membatasi pemrosesan data Anda dalam situasi tertentu</li>
                        <li><strong>Portabilitas:</strong> Menerima data Anda dalam format yang dapat dibaca mesin</li>
                        <li><strong>Penolakan:</strong> Menolak pemrosesan data untuk tujuan tertentu</li>
                      </ul>
                      <p className="mt-2">
                        Untuk menggunakan hak-hak ini, silakan hubungi kami melalui pengaturan akun atau email privacy@nextstep.com
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">7. Cookie dan Teknologi Pelacakan</h3>
                      <p>
                        Kami menggunakan cookie dan teknologi serupa untuk menjaga sesi login Anda, mengingat preferensi, dan menganalisis penggunaan platform. Anda dapat mengatur browser Anda untuk menolak cookie, tetapi beberapa fitur mungkin tidak berfungsi dengan baik.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">8. Layanan Pihak Ketiga</h3>
                      <p className="mb-2">Platform kami mengintegrasikan layanan pihak ketiga:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>Google OAuth:</strong> Untuk autentikasi (tunduk pada Kebijakan Privasi Google)</li>
                        <li><strong>AI Providers:</strong> Untuk menghasilkan konten pembelajaran dan rekomendasi</li>
                        <li><strong>Analytics Tools:</strong> Untuk memahami penggunaan dan meningkatkan layanan</li>
                      </ul>
                      <p className="mt-2">
                        Layanan ini memiliki kebijakan privasi sendiri. Kami mendorong Anda untuk membacanya.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">9. Privasi Anak</h3>
                      <p>
                        Layanan kami tidak ditujukan untuk anak-anak di bawah usia 13 tahun. Kami tidak secara sengaja mengumpulkan informasi pribadi dari anak-anak. Jika Anda adalah orang tua dan mengetahui bahwa anak Anda memberikan informasi pribadi kepada kami, hubungi kami untuk menghapusnya.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">10. Transfer Data Internasional</h3>
                      <p>
                        Data Anda mungkin diproses di server yang berlokasi di luar negara Anda. Kami memastikan bahwa transfer tersebut mematuhi standar perlindungan data yang sesuai dan menggunakan langkah-langkah keamanan yang memadai.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">11. Perubahan Kebijakan</h3>
                      <p>
                        Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Perubahan akan diposting di halaman ini dengan tanggal "Terakhir diperbarui" yang baru. Kami mendorong Anda untuk meninjau kebijakan ini secara berkala.
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">12. Kontak</h3>
                      <p>
                        Jika Anda memiliki pertanyaan, kekhawatiran, atau permintaan terkait privasi data Anda, silakan hubungi kami:
                      </p>
                      <ul className="list-none pl-0 mt-2 space-y-1">
                        <li>Email: privacy@nextstep.com</li>
                        <li>Melalui fitur bantuan di platform NEXTSTEP</li>
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setShowPrivacy(false)}
                      className="px-6 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
                    >
                      Tutup
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
}
