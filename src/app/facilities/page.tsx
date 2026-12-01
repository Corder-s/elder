"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Building2, BedDouble, Search, ArrowLeft, Plus, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/context/AuthContext";

export default function FacilitiesPage() {
  const { hasPermission } = useAuth();
  const [rooms, setRooms] = useState<any[]>([]);
  const [beds, setBeds] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openAddRoom, setOpenAddRoom] = useState(false);
  const [newRoom, setNewRoom] = useState({ roomNumber: "", wardName: "", totalBeds: "2" });

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/facilities");
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to load facilities");
      setRooms(j.rooms || []);
      setBeds(j.beds || []);
      setStats(j.stats || {});
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFacilities();
  }, [loadFacilities]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/facilities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "room",
        roomNumber: newRoom.roomNumber,
        wardName: newRoom.wardName,
        totalBeds: Number(newRoom.totalBeds) || 1,
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || "Room creation failed");
      return;
    }
    const count = Math.max(1, Math.min(10, Number(newRoom.totalBeds) || 1));
    for (let i = 1; i <= count; i++) {
      await fetch("/api/facilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "bed",
          roomId: j.room.id,
          bedCode: `${newRoom.roomNumber}-B${i}`,
        }),
      });
    }
    setOpenAddRoom(false);
    setNewRoom({ roomNumber: "", wardName: "", totalBeds: "2" });
    await loadFacilities();
  };

  const filteredRooms = rooms.filter(
    (r) =>
      (r.room_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.ward_name || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A]">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Rooms &amp; Beds</h1>
              <p className="text-[11px] text-[#556B7A]">Live accommodation &amp; occupancy</p>
            </div>
          </div>
          {hasPermission("facility:manage") && (
            <Button size="sm" onClick={() => setOpenAddRoom(true)} className="bg-[#123B4A] text-white text-xs h-9 rounded-xl font-bold px-3 flex items-center gap-1">
              <Plus className="h-4 w-4" /> Add Room
            </Button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-3 rounded-2xl bg-white border border-[#DCE4EA] shadow-card">
            <p className="text-[10px] font-bold uppercase text-[#556B7A]">Total Beds</p>
            <p className="text-xl font-black text-[#172B3A]">{stats.totalBeds ?? 0}</p>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-[#DCE4EA] shadow-card">
            <p className="text-[10px] font-bold uppercase text-[#556B7A]">Occupied</p>
            <p className="text-xl font-black text-[#123B4A]">{stats.occupiedBeds ?? 0}</p>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-[#DCE4EA] shadow-card">
            <p className="text-[10px] font-bold uppercase text-[#556B7A]">Available</p>
            <p className="text-xl font-black text-[#16A34A]">{stats.availableBeds ?? 0}</p>
          </div>
        </div>

        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search room number or ward..."
          icon={<Search className="h-4 w-4 text-[#556B7A]" />}
          className="h-11 rounded-2xl bg-white border-[#DCE4EA] text-xs"
        />

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">Loading rooms &amp; beds...</div>
        ) : filteredRooms.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">No rooms configured yet.</div>
        ) : (
          <div className="space-y-3">
            {filteredRooms.map((rm) => {
              const roomBeds = beds.filter((b) => b.room_id === rm.id);
              return (
                <div key={rm.id} className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 rounded-2xl bg-[#E6F4F3] text-[#123B4A] flex items-center justify-center">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-[#172B3A]">Room {rm.room_number} • {rm.ward_name}</p>
                        <p className="text-[10px] text-[#556B7A]">{rm.branch_name || "Main Facility"}</p>
                      </div>
                    </div>
                    <Badge variant="purple" className="text-[10px]">{roomBeds.length} Beds</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {roomBeds.map((b) => (
                      <span
                        key={b.id}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 border ${
                          b.current_resident_id
                            ? "bg-[#E6F4F3] text-[#0E2E3A] border-[#DDD6FE]"
                            : "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]"
                        }`}
                      >
                        <BedDouble className="h-3 w-3" />
                        {b.bed_code}: {b.resident_name || "Available"}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Modal isOpen={openAddRoom} onClose={() => setOpenAddRoom(false)} title="Create Room & Beds">
          <form onSubmit={handleCreateRoom} className="space-y-3 pt-2">
            <Input required placeholder="Room Number (e.g. 101)" value={newRoom.roomNumber} onChange={(e) => setNewRoom({ ...newRoom, roomNumber: e.target.value })} />
            <Input required placeholder="Ward Name (e.g. Sunrise Ward)" value={newRoom.wardName} onChange={(e) => setNewRoom({ ...newRoom, wardName: e.target.value })} />
            <Input required type="number" min="1" max="10" placeholder="Number of Beds" value={newRoom.totalBeds} onChange={(e) => setNewRoom({ ...newRoom, totalBeds: e.target.value })} />
            <Button type="submit" className="w-full h-11 rounded-2xl bg-[#123B4A] text-white font-bold text-xs">Save Room &amp; Generate Beds</Button>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
