"use client";

import { useState } from "react";
import { Slider } from "../ui/slider";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/contexts/session-context";

interface MoodFormProps {
  onSuccess?: () => void;
}

export function MoodForm({ onSuccess }: MoodFormProps) {
  const [moodScore, setMoodScore] = useState(50);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { user, isAuthenticated, loading } = useSession();

  const handleSaveMood = async () => {
    setIsLoading(true);
    try {
      // Here you would typically save the mood to your backend/database
      console.log("Saving mood:", moodScore);

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Call the success callback to close the modal
      onSuccess?.();
    } catch (error) {
      console.error("Error saving mood:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const emotions = [
    { value: 0, label: "😭", description: "Very Low" },
    { value: 25, label: "😔", description: "Low" },
    { value: 50, label: "🙂", description: "Neutral" },
    { value: 75, label: "😊", description: "Good" },
    { value: 100, label: "🤩", description: "Great" },
  ];

  const currentEmotion =
    emotions.find((em) => Math.abs(moodScore - em.value) < 15) || emotions[2];

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      alert("Authentication required");
      router.push("/login");
      return;
    }

    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("/api/mood", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ score: moodScore }),
      });
      if (!response.ok) {
        const error = await response.json();
        console.error("Mood Form: Error response: ", error);
        throw new Error(error.error || "Failed to track mood");
      }
      const data = await response.json();
      alert("Mood tracked successfully");
      onSuccess?.();
    } catch (err) {
      console.error("Mood tracking error:", err);
      
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 py-4">
      <div className="text-center space-y-2">
        <div className="text-4xl">{currentEmotion.label}</div>
        <div className="text-sm text-muted-foreground">
          {currentEmotion.description}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between px-2">
          {emotions.map((em) => (
            <div
              key={em.value}
              className={`cursor-pointer transition-opacity ${
                Math.abs(moodScore - em.value) < 15
                  ? "opacity-100"
                  : "opacity-50"
              }`}
              onClick={() => setMoodScore(em.value)}
            >
              <div className="text-2xl">{em.label}</div>
            </div>
          ))}
        </div>

        <Slider
          value={[moodScore]}
          onValueChange={(value) => setMoodScore(value[0])}
          min={0}
          max={100}
          step={1}
          className="py-4"
        />
      </div>
      <Button
        onClick={handleSubmit}
        disabled={isLoading || loading}
        className="w-full"
      >
        {isLoading ? "Saving..." : "Save Mood"}
      </Button>
    </div>
  );
}
