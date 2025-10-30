"use client";

import { useState } from "react";
import { Wind, Music2 } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent } from "../ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { BreathingGame } from "./breathing-game";

export const AnxietyGames = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setOpen(true)}
      >
        <Card className="cursor-pointer border-primary/10 hover:bg-primary/5 transition">
          <CardContent className="p-4 flex items-start gap-4">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-500">
              <Wind className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-semibold">Breathing Exercise</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Follow calming breathing exercises with visual guidance
              </p>
              <div className="flex items-center gap-2 mt-3 text-muted-foreground text-sm">
                <Music2 className="h-4 w-4" /> 5 mins
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Breathing Patterns</DialogTitle>
          </DialogHeader>
          <BreathingGame />
        </DialogContent>
      </Dialog>
    </>
  );
};
