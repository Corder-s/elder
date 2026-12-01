"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { AnimatedButton } from "@/components/motion/MotionPrimitives";
import { LogoutDoorBadge } from "@/components/illustrations/HealthcareIllustrations";
import { useAuth } from "@/context/AuthContext";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LogoutConfirmModal({ isOpen, onClose }: LogoutConfirmModalProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onClose();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-xs text-center p-6 rounded-[28px]">
      <div className="space-y-4">
        <LogoutDoorBadge />

        <div className="space-y-1.5">
          <h3 className="text-lg font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Log Out
          </h3>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
            Are you sure you want to log out of ElderCare OS?
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <AnimatedButton
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            disabled={loggingOut}
            className="w-full rounded-2xl"
          >
            Cancel
          </AnimatedButton>
          <AnimatedButton
            type="button"
            variant="gradient"
            size="md"
            loading={loggingOut}
            onClick={handleLogout}
            className="w-full rounded-2xl"
          >
            {loggingOut ? "Signing out..." : "Log Out"}
          </AnimatedButton>
        </div>
      </div>
    </Modal>
  );
}
