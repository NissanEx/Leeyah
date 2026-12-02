"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  Phone,
  Minimize2,
  Maximize2,
  X,
  Loader2,
} from "lucide-react";
import { useUser } from "@/lib/hooks/useUser";
import {
  ICE_SERVERS,
  makeRoomId,
  sendSignal,
  subscribeToRoom,
} from "@/lib/webrtc";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  otherUserId: string;
  otherUserName: string;
  otherUserInitials: string;
  otherUserAvatar?: string | null;
  mode: "caller" | "receiver"; // caller = yang mulai, receiver = yang dijawab
};

type CallStatus = "idle" | "calling" | "ringing" | "connected" | "ended";

export default function VideoCallModal({
  isOpen,
  onClose,
  otherUserId,
  otherUserName,
  otherUserInitials,
  otherUserAvatar,
  mode,
}: Props) {
  const { user } = useUser();
  const [status, setStatus] = useState<CallStatus>(
    mode === "caller" ? "calling" : "ringing"
  );
  const [minimized, setMinimized] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [remoteConnected, setRemoteConnected] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const roomIdRef = useRef<string>("");

  /* ============================================================
     INIT CALL
     ============================================================ */
  useEffect(() => {
    if (!isOpen || !user) return;

    const roomId = makeRoomId(user.id, otherUserId);
    roomIdRef.current = roomId;
    let cancelled = false;

    const init = async () => {
      try {
        /* 1. Get local stream */
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 720 }, height: { ideal: 720 } },
          audio: true,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        /* 2. Create peer connection */
        const peer = new RTCPeerConnection(ICE_SERVERS);
        peerRef.current = peer;

        /* 3. Add local tracks */
        stream.getTracks().forEach((track) => {
          peer.addTrack(track, stream);
        });

        /* 4. Receive remote stream */
        const remoteStream = new MediaStream();
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }

        peer.ontrack = (e) => {
          e.streams[0].getTracks().forEach((track) => {
            remoteStream.addTrack(track);
          });
          setRemoteConnected(true);
          setStatus("connected");
        };

        /* 5. ICE candidates → kirim ke peer */
        peer.onicecandidate = (e) => {
          if (e.candidate) {
            sendSignal(
              roomId,
              user.id,
              "ice",
              e.candidate.toJSON(),
              otherUserId
            );
          }
        };

        /* 6. Subscribe signals */
        unsubscribeRef.current = subscribeToRoom(roomId, async (signal) => {
          if (signal.sender_id === user.id) return; // skip own

          try {
            if (signal.type === "offer" && mode === "receiver") {
              /* Set remote offer */
              await peer.setRemoteDescription(
                new RTCSessionDescription(signal.payload)
              );

              /* Create answer */
              const answer = await peer.createAnswer();
              await peer.setLocalDescription(answer);

              /* Send answer */
              await sendSignal(
                roomId,
                user.id,
                "answer",
                answer,
                otherUserId
              );

              setStatus("connected");
            } else if (signal.type === "answer" && mode === "caller") {
              /* Set remote answer */
              await peer.setRemoteDescription(
                new RTCSessionDescription(signal.payload)
              );
            } else if (signal.type === "ice") {
              await peer.addIceCandidate(
                new RTCIceCandidate(signal.payload)
              );
            } else if (signal.type === "end" || signal.type === "leave") {
              handleRemoteEnd();
            }
          } catch (err) {
            console.error("[Call] signal error:", err);
          }
        });

        /* 7. Kalau caller → kirim offer */
        if (mode === "caller") {
          const offer = await peer.createOffer();
          await peer.setLocalDescription(offer);

          await sendSignal(roomId, user.id, "offer", offer, otherUserId);
        } else {
          /* Receiver — kirim "join" signal biar caller tau */
          await sendSignal(roomId, user.id, "join", null, otherUserId);
        }
      } catch (err) {
        console.error("[Call] init error:", err);
        alert("Tidak bisa akses kamera/mic");
        onClose();
      }
    };

    init();

    return () => {
      cancelled = true;
      endCall();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user?.id, otherUserId]);

  /* ============================================================
     END CALL
     ============================================================ */
  const endCall = async () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }

    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    /* Kirim signal end */
    if (user && roomIdRef.current) {
      await sendSignal(
        roomIdRef.current,
        user.id,
        "end",
        null,
        otherUserId
      ).catch(() => {});
    }

    setStatus("ended");
    setTimeout(onClose, 500);
  };

  const handleRemoteEnd = () => {
    setStatus("ended");
    setTimeout(onClose, 500);
  };

  const handleClose = () => {
    endCall();
  };

  /* ============================================================
     TOGGLE MIC / CAM
     ============================================================ */
  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => (t.enabled = !micOn));
    setMicOn((v) => !v);
  };

  const toggleCam = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((t) => (t.enabled = !camOn));
    setCamOn((v) => !v);
  };

  if (!isOpen) return null;

  /* ============================================================
     MINIMIZED VIEW
     ============================================================ */
  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-[80] flex w-64 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-black shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2">
          <p className="text-[10px] font-medium text-white">
            {otherUserName}
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => setMinimized(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            >
              <Maximize2 size={11} />
            </button>
            <button
              onClick={handleClose}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
            >
              <PhoneOff size={11} />
            </button>
          </div>
        </div>
        {/* Video preview */}
        <div className="relative aspect-video bg-gray-900">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="absolute bottom-1 right-1 h-12 w-12 rounded-full object-cover ring-2 ring-white"
          />
        </div>
      </div>
    );
  }

  /* ============================================================
     FULL VIEW
     ============================================================ */
  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          {otherUserAvatar ? (
            <img
              src={otherUserAvatar}
              alt={otherUserName}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-white/20"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gray-600 to-gray-800 text-xs font-bold text-white ring-2 ring-white/20">
              {otherUserInitials}
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-white">
              {otherUserName}
            </p>
            <p className="text-[10px] text-white/60">
              {status === "calling" && "Memanggil..."}
              {status === "ringing" && "Berdering..."}
              {status === "connected" && "Tersambung"}
              {status === "ended" && "Panggilan berakhir"}
            </p>
          </div>
        </div>

        <button
          onClick={() => setMinimized(true)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
        >
          <Minimize2 size={16} />
        </button>
      </div>

      {/* Main video */}
      <div className="relative flex-1 overflow-hidden">
        {/* Remote video (full) */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Overlay: Waiting state */}
        {!remoteConnected && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80 backdrop-blur-sm">
            {otherUserAvatar ? (
              <img
                src={otherUserAvatar}
                alt={otherUserName}
                className="mb-4 h-24 w-24 rounded-full object-cover ring-4 ring-white/10"
              />
            ) : (
              <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-gray-600 to-gray-800 text-3xl font-bold text-white ring-4 ring-white/10">
                {otherUserInitials}
              </div>
            )}
            <p className="mb-2 text-lg font-semibold text-white">
              {otherUserName}
            </p>
            <div className="flex items-center gap-2 text-white/60">
              <Loader2 size={14} className="animate-spin" />
              <span className="text-xs">
                {status === "calling" ? "Memanggil..." : "Menunggu jawaban..."}
              </span>
            </div>

            {/* Pulse rings */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-32 w-32 animate-ping rounded-full border-2 border-white/10" />
            </div>
          </div>
        )}

        {/* Local video (floating) */}
        <div className="absolute bottom-4 right-4 h-32 w-24 overflow-hidden rounded-2xl border-2 border-white/20 bg-gray-900 shadow-2xl sm:h-40 sm:w-32 md:h-48 md:w-36">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          {!camOn && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <VideoOff size={20} className="text-white/60" />
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex shrink-0 items-center justify-center gap-3 py-6">
        {/* Mic */}
        <button
          onClick={toggleMic}
          className={`flex h-14 w-14 items-center justify-center rounded-full transition-all ${
            micOn
              ? "bg-white/10 text-white hover:bg-white/20"
              : "bg-red-500 text-white hover:bg-red-600"
          }`}
        >
          {micOn ? <Mic size={20} /> : <MicOff size={20} />}
        </button>

        {/* End call */}
        <button
          onClick={handleClose}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg transition-all hover:bg-red-600 hover:scale-105 active:scale-95"
        >
          <PhoneOff size={24} />
        </button>

        {/* Camera */}
        <button
          onClick={toggleCam}
          className={`flex h-14 w-14 items-center justify-center rounded-full transition-all ${
            camOn
              ? "bg-white/10 text-white hover:bg-white/20"
              : "bg-red-500 text-white hover:bg-red-600"
          }`}
        >
          {camOn ? <VideoIcon size={20} /> : <VideoOff size={20} />}
        </button>
      </div>
    </div>
  );
}