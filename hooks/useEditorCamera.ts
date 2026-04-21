
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Point } from '../services/editorTools';

interface CameraConfig {
    minScale: number;
    maxScale: number;
    zoomSensitivity: number;
}

export const useEditorCamera = (
    containerRef: React.RefObject<HTMLDivElement>, 
    initialScale = 1,
    config: CameraConfig = { minScale: 0.05, maxScale: 30, zoomSensitivity: 0.001 }
) => {
    const [scale, setScale] = useState(initialScale);
    const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const panStartRef = useRef<Point>({ x: 0, y: 0 });

    // Convert Screen (Mouse) Coordinates to Canvas (Pixel) Coordinates
    const screenToWorld = useCallback((clientX: number, clientY: number, canvasRect: DOMRect): Point => {
        return {
            x: Math.floor((clientX - canvasRect.left) / scale),
            y: Math.floor((clientY - canvasRect.top) / scale)
        };
    }, [scale]);

    // Center the camera on specific content
    const centerOn = useCallback((contentWidth: number, contentHeight: number, padding = 40) => {
        if (!containerRef.current) return;
        const containerW = containerRef.current.clientWidth;
        const containerH = containerRef.current.clientHeight;

        const availableW = containerW - padding * 2;
        const availableH = containerH - padding * 2;

        const fitScale = Math.min(4, Math.min(availableW / contentWidth, availableH / contentHeight) * 0.9);
        
        const centeredX = (containerW - (contentWidth * fitScale)) / 2;
        const centeredY = (containerH - (contentHeight * fitScale)) / 2;

        setScale(fitScale);
        setPan({ x: centeredX, y: centeredY });
    }, [containerRef]);

    // Handle Mouse Wheel Zooming
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            
            let delta = -e.deltaY;
            // Trackpad vs Mouse Wheel normalization
            if (Math.abs(delta) > 50) {
                 delta = Math.sign(delta) * 0.15;
            } else {
                 delta = delta * config.zoomSensitivity;
            }

            const rect = container.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            setScale(prevScale => {
                const newScale = Math.max(config.minScale, Math.min(config.maxScale, prevScale + (prevScale * delta)));
                
                // Zoom towards mouse pointer
                setPan(prevPan => {
                     const worldX = (mouseX - prevPan.x) / prevScale;
                     const worldY = (mouseY - prevPan.y) / prevScale;
                     
                     return {
                         x: mouseX - (worldX * newScale),
                         y: mouseY - (worldY * newScale)
                     };
                });

                return newScale;
            });
        };

        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, [config.minScale, config.maxScale, config.zoomSensitivity]);

    // Pan Handlers
    const startPan = (clientX: number, clientY: number) => {
        setIsPanning(true);
        panStartRef.current = { x: clientX - pan.x, y: clientY - pan.y };
    };

    const updatePan = (clientX: number, clientY: number) => {
        if (!isPanning) return;
        setPan({
            x: clientX - panStartRef.current.x,
            y: clientY - panStartRef.current.y
        });
    };

    const endPan = () => setIsPanning(false);

    return {
        scale,
        setScale,
        pan,
        setPan,
        isPanning,
        startPan,
        updatePan,
        endPan,
        centerOn,
        screenToWorld
    };
};
