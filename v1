-- ============================================================
-- RIEL PRIVATE: OFFICIALLY RESTORED WINDUI ARCHITECTURE (MONTH 10)
-- Version: 1.50
-- 100% Pure Lua 5.1 & Delta Executor Android Compatibility
-- ============================================================

local RIEL_VERSION = "1.50"

print("==================================================")
print("🛡️ [Riel Private v" .. RIEL_VERSION .. "] Initializing Script on Delta Executor...")
print("🛡️ [Riel Private v" .. RIEL_VERSION .. "] Place ID: " .. tostring(game.PlaceId))
print("==================================================")

-- ============================================================
-- RE-RUN GUARD (v1.50)
-- ============================================================
-- Executing this script a second time (a very common habit in executors) used to stack
-- a COMPLETE second copy on top of the first one:
--   * `hookmetamethod(game, "__namecall", ...)` and `hookfunction(<remote>.FireServer, ...)`
--     were installed again -> every remote fire of the whole game went through TWO
--     interceptors, then THREE, then FOUR ... (each pass also resolves the generator
--     instance, which used to rebuild the whole getnilinstances() list).
--   * every RenderStepped / Stepped / Heartbeat connection was connected again.
--   * every worker thread was started again.
-- The cost therefore grew with EVERY execution of the script and the client became
-- slower and slower until it crashed. The previous copy is shut down first.
if getgenv then
    local gv = getgenv()
    if gv.__RIEL_PREVIOUS_RUN then
        pcall(function() gv.__RIEL_PREVIOUS_RUN() end)
    end
    gv.__RIEL_PREVIOUS_RUN = nil
    gv.__RIEL_ACTIVE = true
end
_G.__RIEL_ACTIVE = true

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local HttpService = game:GetService("HttpService")
local TweenService = game:GetService("TweenService")
local weathers = {"Cloudy", "Snow", "Storm", "Radiant", "SharkHunt", "Wind"}

-- Non-blocking LocalPlayer resolution
local player = Players.LocalPlayer
local waitStart = tick()
while not player and (tick() - waitStart) < 8 do
    task.wait(0.1)
    player = Players.LocalPlayer
end

local character = player and player.Character
local humanoid = character and character:FindFirstChildOfClass("Humanoid")

local cleanAllESPs = nil

if player then
    player.CharacterAdded:Connect(function(newChar)
        character = newChar
        humanoid = newChar:WaitForChild("Humanoid", 5)

        -- Map change / character respawn watchdog:
        -- 1. Wipe stale ESP highlights/billboards from previous match
        -- 2. Ensure WindUI ScreenGui instances remain active and parented
        task.spawn(function()
            task.wait(0.4)
            if cleanAllESPs then pcall(cleanAllESPs) end
            if WindUI and WindUI.ScreenGui then
                local container = getGuiContainer()
                if not WindUI.ScreenGui.Parent or not WindUI.ScreenGui:IsDescendantOf(game) then
                    pcall(function() WindUI.ScreenGui.Parent = container end)
                end
                if WindUI.NotificationGui and (not WindUI.NotificationGui.Parent or not WindUI.NotificationGui:IsDescendantOf(game)) then
                    pcall(function() WindUI.NotificationGui.Parent = container end)
                end
                if WindUI.DropdownGui and (not WindUI.DropdownGui.Parent or not WindUI.DropdownGui:IsDescendantOf(game)) then
                    pcall(function() WindUI.DropdownGui.Parent = container end)
                end
                if WindUI.TooltipGui and (not WindUI.TooltipGui.Parent or not WindUI.TooltipGui:IsDescendantOf(game)) then
                    pcall(function() WindUI.TooltipGui.Parent = container end)
                end
            end
        end)
    end)
end

-- ============================================================
-- GUI CONTAINER RESOLUTION (DELTA HUI -> COREGUI -> PLAYERGUI)
-- ============================================================
local function getGuiContainer()
    local ok_hui, hui = pcall(function() return gethui() end)
    if ok_hui and hui and typeof(hui) == "Instance" then
        return hui
    end

    local okCg, cg = pcall(function() return game:GetService("CoreGui") end)
    if okCg and cg and typeof(cg) == "Instance" then
        local canWrite = pcall(function()
            local test = Instance.new("Folder")
            test.Parent = cg
            test:Destroy()
        end)
        if canWrite then return cg end
    end

    if player then
        local pg = player:FindFirstChildOfClass("PlayerGui") or player:FindFirstChild("PlayerGui")
        if pg then return pg end
        local okWait, waitedPg = pcall(function() return player:WaitForChild("PlayerGui", 5) end)
        if okWait and waitedPg then return waitedPg end
    end

    return game:GetService("CoreGui")
end

-- Master script running state
local scriptRunning = true
local charAddedConn = nil
local killerAimConn = nil
-- floating button handled natively by WindUI OpenButton

-- Master Automation Session Counters
local repairSession = 0
local saveSession = 0
local catchSession = 0
local palletSession = 0
local parrySession = 0
local dodgeSession = 0

-- Master Automation Toggle States (Shared across all features)
local autoRepairEnabled = false
local autoSkillCheckEnabled = true    -- Default ON
local autoPalletEnabled = false
local autoParryEnabled = false
local autoSaveEnabled = false
local killerESPEnabled = false
local genESPEnabled = false
local survivorESPEnabled = false
local autoCatchEnabled = false
local autoAimSurvivorEnabled = false
local autoHitSurvivorEnabled = false
local autoHookSurvivorEnabled = false
local autoDodgeEnabled = false
local autoRoleAdaptEnabled = true     -- Default ON
local flyEnabled = false
local didEnabled = false
local noClipEnabled = false
local currentRepairPoint = nil
local currentKillerTarget = nil

-- Thread handles
local autoFarmSpeedThread = nil
local autoMountAnehThread = nil
local autoMountBotakThread = nil
local autoFarmGemsThread = nil
local autoFarmXPThread = nil
local autoRebirthThread = nil
local autoFishingThread = nil
local autoEggThread = nil
local selectedEgg = "Red Crystal"

-- Forward declaration of Window & StopScript
local Window = nil
local stopScript = nil
-- ============================================================
-- FORWARD DECLARATIONS FOR REGISTER SCOPING & STOP SCRIPT
-- ============================================================
local updateNoClip = nil
local stopFly = nil
local cleanKillerESP = nil
local cleanGenESP = nil
local cleanSurvivorESP = nil
local getVDRemotes = nil
local isPlayerKiller = nil


-- ============================================================
-- GLOBAL CLEAN SHUTDOWN & SCRIPT STOPPER
-- ============================================================
stopScript = function()
    if not scriptRunning then return end
    scriptRunning = false

    print("[Riel Private] Stopping all automations and closing UI...")

    -- v1.50: this copy is no longer the "current" one.
    pcall(function()
        if getgenv then getgenv().__RIEL_PREVIOUS_RUN = nil end
    end)

    -- 1. Disable all automation toggles
    autoRepairEnabled = false
    autoSkillCheckEnabled = false
    autoPalletEnabled = false
    autoParryEnabled = false
    autoSaveEnabled = false
    killerESPEnabled = false
    genESPEnabled = false
    survivorESPEnabled = false
    autoCatchEnabled = false
    autoAimSurvivorEnabled = false
    autoHitSurvivorEnabled = false
    autoHookSurvivorEnabled = false
    autoDodgeEnabled = false
    autoRoleAdaptEnabled = true
    flyEnabled = false
    didEnabled = false
    noClipEnabled = false

    -- Invalidate sessions
    repairSession = (repairSession or 0) + 1
    saveSession = (saveSession or 0) + 1
    catchSession = (catchSession or 0) + 1
    palletSession = (palletSession or 0) + 1
    parrySession = (parrySession or 0) + 1
    dodgeSession = (dodgeSession or 0) + 1

    -- 2. Restore character state
    pcall(function()
        if updateNoClip then updateNoClip(false) end
    end)
    pcall(function()
        if stopFly then stopFly() end
    end)
    if currentRepairPoint then
        pcall(function()
            local remotes = getVDRemotes and getVDRemotes()
            if remotes and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                remotes.Generator.RepairEvent:FireServer(currentRepairPoint, false, nil, HttpService:GenerateGUID(false), player and player.Character)
            end
        end)
        currentRepairPoint = nil
    end

    -- 3. Cancel background threads
    local threadList = {
        autoFarmSpeedThread,
        autoMountAnehThread,
        autoMountBotakThread,
        autoFarmGemsThread,
        autoFarmXPThread,
        autoRebirthThread,
        autoFishingThread,
        autoEggThread
    }
    for _, th in ipairs(threadList) do
        if th and typeof(th) == "thread" then
            pcall(function() task.cancel(th) end)
        end
    end

    -- 4. Disconnect connections
    if killerAimConn then
        pcall(function() killerAimConn:Disconnect() end)
        killerAimConn = nil
    end
    if charAddedConn then
        pcall(function() charAddedConn:Disconnect() end)
        charAddedConn = nil
    end

    -- 5. Clean up ESP visuals
    -- v1.50: the three calls below were DEAD CODE. `cleanKillerESP`, `cleanGenESP` and
    -- `cleanSurvivorESP` are declared as LOCALS inside the Violence District module,
    -- which is a separate scope - so from the base script they resolved to (always nil)
    -- GLOBALS and nothing was ever cleaned. The real cleanup now goes through the
    -- module's shutdown bridge, which also sweeps the leftovers of the previous map
    -- out of the workspace.
    pcall(function()
        if _G.RielShutdownVD then
            _G.RielShutdownVD()
        end
    end)
    if cleanKillerESP then pcall(cleanKillerESP) end
    if cleanGenESP then pcall(cleanGenESP) end
    if cleanSurvivorESP then pcall(cleanSurvivorESP) end

    -- 6. Destroy WindUI Window & ScreenGuis
    pcall(function()
        if Window and not Window.Destroyed and typeof(Window.Destroy) == "function" then
            Window:Destroy()
        end
    end)
    pcall(function()
        if WindUI then
            WindUI.Window = nil
        end
    end)
    if getgenv then getgenv().WindUI = nil end
    _G.WindUI = nil
    WindUI = nil
    Window = nil
    pcall(function()
        local coreGui = game:GetService("CoreGui")
        local playerGui = player and player:FindFirstChild("PlayerGui")
        for _, parent in ipairs({coreGui, playerGui}) do
            if parent then
                for _, child in ipairs(parent:GetChildren()) do
                    if child.Name:lower():find("windui") or child.Name:lower():find("riel") then
                        pcall(function() child:Destroy() end)
                    end
                end
            end
        end
    end)

    print("[Riel Private] Script stopped and UI closed successfully.")
end

-- ============================================================
-- BULLETPROOF WINDUI LOADER (MONTH 10 ORIGINAL ENGINE)
-- ============================================================
local WindUI = nil

local function isWindUIValid(lib)
    if not lib or type(lib) ~= "table" or type(lib.CreateWindow) ~= "function" then
        return false
    end
    local ok, win = pcall(function()
        return lib.ScreenGui and lib.ScreenGui.Parent and lib.ScreenGui:FindFirstChild("Window")
    end)
    return ok and win ~= nil
end

-- Clean up any existing WindUI Window singleton if already loaded (only reuse matching version)
if getgenv and getgenv().WindUI then
    if isWindUIValid(getgenv().WindUI) and getgenv().WindUI._RielVersion == RIEL_VERSION then
        pcall(function()
            if getgenv().WindUI.Window and typeof(getgenv().WindUI.Window.Destroy) == "function" then
                getgenv().WindUI.Window:Destroy()
            end
        end)
        getgenv().WindUI.Window = nil
        WindUI = getgenv().WindUI
    else
        pcall(function()
            if getgenv().WindUI.Window and typeof(getgenv().WindUI.Window.Destroy) == "function" then
                getgenv().WindUI.Window:Destroy()
            end
            if getgenv().WindUI.ScreenGui then
                getgenv().WindUI.ScreenGui:Destroy()
            end
        end)
        getgenv().WindUI = nil
    end
end
if not WindUI and _G.WindUI then
    if isWindUIValid(_G.WindUI) and _G.WindUI._RielVersion == RIEL_VERSION then
        pcall(function()
            if _G.WindUI.Window and typeof(_G.WindUI.Window.Destroy) == "function" then
                _G.WindUI.Window:Destroy()
            end
        end)
        _G.WindUI.Window = nil
        WindUI = _G.WindUI
    else
        pcall(function()
            if _G.WindUI.Window and typeof(_G.WindUI.Window.Destroy) == "function" then
                _G.WindUI.Window:Destroy()
            end
            if _G.WindUI.ScreenGui then
                _G.WindUI.ScreenGui:Destroy()
            end
        end)
        _G.WindUI = nil
    end
end

if not WindUI or type(WindUI.CreateWindow) ~= "function" then
    -- Try local file only if it includes the updated RefreshLayout engine
    pcall(function()
        if readfile and isfile and isfile("windui.lua") then
            local raw = readfile("windui.lua")
            if raw and #raw > 100000 and raw:find("RefreshLayout", 1, true) then
                local fn = loadstring(raw)
                if fn then
                    local lib = fn()
                    if lib and type(lib.CreateWindow) == "function" then
                        WindUI = lib
                        print("[Riel Private] WindUI loaded from local file windui.lua")
                    end
                end
            end
        end
    end)
end

if not WindUI or type(WindUI.CreateWindow) ~= "function" then
    local urls = {
        "https://raw.githubusercontent.com/rionmaulanaa2/Riel-Private/main/windui.lua?v=" .. RIEL_VERSION .. "&t=" .. tostring(tick()),
        "https://raw.githubusercontent.com/rionmaulanaa2/Riel-Private/main/windui.lua",
        "https://raw.githubusercontent.com/Footagesus/WindUI/main/dist/main.lua",
        "https://github.com/Footagesus/WindUI/releases/latest/download/main.lua"
    }

    for _, url in ipairs(urls) do
        local ok_http, raw = pcall(function()
            return game:HttpGet(url, true)
        end)
        if ok_http and raw and #raw > 100000 then
            -- Sanitize any Luau-specific compound assignment operators for 100% pure Lua 5.1 compatibility
            raw = raw:gsub("ao%.Camera%.CFrame%+=ao%.Camera%.CFrame%.LookVector%*aw", "ao.Camera.CFrame=ao.Camera.CFrame+(ao.Camera.CFrame.LookVector*aw)")
            raw = raw:gsub("ao%.Camera%.CFrame%+=ao%.Camera%.CFrame%.LookVector%*aA", "ao.Camera.CFrame=ao.Camera.CFrame+(ao.Camera.CFrame.LookVector*aA)")
            -- Sanitize Luau type annotations on the fly for pure Lua 5.1 / Delta compatibility
            raw = raw:gsub("type%s+ConfigType__DARKLUA_TYPE_a%s*=%s*%{[^%}]*%}", "")
            raw = raw:gsub("function%s+am%.GetGlassFrame%s*%(%s*an%s*,%s*ao%s*:%s*number%s*%)%s*:%s*%([^%)]*%)", "function am.GetGlassFrame(an,ao)")
            raw = raw:gsub("local%s+aq%s*:%s*number", "local aq")
            raw = raw:gsub("function%s*%(%s*aA%s*:%s*InputObject%s*%)", "function(aA)")
            raw = raw:gsub("function%s+al%.New%s*%(%s*am%s*,%s*an%s*:%s*ConfigType__DARKLUA_TYPE_a%s*%)", "function al.New(am,an)")
            raw = raw:gsub("function%s+aw%.Topbar%.Button%s*%(%s*z%s*,%s*A%s*:%s*%{[^%}]*%}%s*%)", "function aw.Topbar.Button(z,A)")

            local ok_load, fn = pcall(function()
                return loadstring(raw)
            end)
            if ok_load and fn then
                local ok_run, lib = pcall(fn)
                if ok_run and lib and type(lib.CreateWindow) == "function" then
                    WindUI = lib
                    print("[Riel Private] WindUI successfully loaded from: " .. url:sub(1, 40) .. "...")
                    break
                end
            end
        end
    end
end

if not WindUI or type(WindUI.CreateWindow) ~= "function" then
    warn("[Riel Private] CRITICAL: Could not load WindUI! Script cannot initialize UI.")
    return
end

-- Cache globally
WindUI._RielVersion = RIEL_VERSION
if getgenv then getgenv().WindUI = WindUI end
_G.WindUI = WindUI

-- Guarantee previous window instance is cleared
pcall(function()
    if WindUI.Window and typeof(WindUI.Window.Destroy) == "function" then
        WindUI.Window:Destroy()
    end
end)
WindUI.Window = nil

-- ============================================================
-- CREATE MAIN WINDOW (MONTH 10 ORIGINAL THEME & OPEN BUTTON)
-- ============================================================
local winOk, winResult = pcall(function()
    return WindUI:CreateWindow({
        Title = " Riel Private v" .. RIEL_VERSION,
        Icon = "shield",
        Size = UDim2.fromOffset(500, 450),
        Transparent = false,
        Theme = "Dark",
        Folder = "RielPrivate",
        OpenButton = {
            Enabled = true,
            OnlyMobile = false,
            Title = "Riel Private v" .. RIEL_VERSION,
            Icon = "shield",
            Position = UDim2.new(0, 20, 0.45, 0),
            Draggable = true,
            OnlyIcon = false
        }
    })
end)

if not winOk or type(winResult) ~= "table" then
    warn("[Riel Private] CreateWindow error: " .. tostring(winResult))
    -- Fallback simple window
    winOk, winResult = pcall(function()
        return WindUI:CreateWindow({
            Title = " Riel Private v" .. RIEL_VERSION,
            Size = UDim2.fromOffset(500, 450),
            Transparent = false,
            Theme = "Dark"
        })
    end)
end

if not winOk or type(winResult) ~= "table" then
    warn("[Riel Private] Retrying fresh WindUI reload...")
    if getgenv then getgenv().WindUI = nil end
    _G.WindUI = nil
    WindUI = nil
    pcall(function()
        if readfile and isfile and isfile("windui.lua") then
            local raw = readfile("windui.lua")
            if raw and #raw > 100000 then
                local fn = loadstring(raw)
                if fn then WindUI = fn() end
            end
        end
    end)
    if not WindUI or type(WindUI.CreateWindow) ~= "function" then
        pcall(function()
            local raw = game:HttpGet("https://raw.githubusercontent.com/rionmaulanaa2/Riel-Private/main/windui.lua", true)
            if raw and #raw > 100000 then
                local fn = loadstring(raw)
                if fn then WindUI = fn() end
            end
        end)
    end
    if WindUI and type(WindUI.CreateWindow) == "function" then
        winOk, winResult = pcall(function()
            return WindUI:CreateWindow({
                Title = " Riel Private v" .. RIEL_VERSION,
                Size = UDim2.fromOffset(500, 450),
                Transparent = false,
                Theme = "Dark"
            })
        end)
    end
end

if not winOk or type(winResult) ~= "table" then
    warn("[Riel Private] CRITICAL: Failed to create Window. Error: " .. tostring(winResult))
    return
end

Window = winResult

-- Ensure mobile floating OpenButton is active
pcall(function()
    if Window and type(Window) == "table" then
        Window.IsPC = false
        Window.IsOpenButtonEnabled = true
    end
end)

-- Ensure Window is OPEN and visible on start
pcall(function()
    if Window and typeof(Window.Open) == "function" then
        Window:Open()
    end
end)

-- Connect Window Destroy Event
pcall(function()
    Window:OnDestroy(function()
        stopScript()
    end)
end)

-- Topbar direct close button hook
task.spawn(function()
    task.wait(0.2)
    pcall(function()
        if Window and Window.TopBarButtons then
            for _, btn in pairs(Window.TopBarButtons) do
                if btn and btn.Name == "Close" and btn.Object then
                    local b = btn.Object:FindFirstChildWhichIsA("GuiButton", true)
                    if b then
                        b.MouseButton1Click:Connect(function()
                            stopScript()
                        end)
                    end
                end
            end
        end
    end)
end)

WindUI:Notify({
    Title = "Script Loaded",
    Content = "Riel Private v" .. RIEL_VERSION .. " by Noirrr!",
    Duration = 5
})

do
local MainTab = Window:Tab({
    Title = "Main",
    Icon = "home"
})

local MainSection = MainTab:Section({
    Title = "Auto Farm"
})

MainSection:Button({
    Title = "❌ Close UI & Stop Script",
    Description = "Safely close the UI and terminate all running features & loops",
    Callback = function()
        stopScript()
    end
})

MainSection:Button({
    Title = "Private Server",
    Description = "Move to Private Server",
    Callback = function()
        loadstring(game:HttpGet("https://pastebin.com/raw/SKSDCPhJ"))()
        WindUI:Notify({
            Title = "Private Server",
            Content = "Moving",
            Duration = 2
        })
    end
})

MainSection:Button({
    Title = "Private Server V2",
    Description = "Move to Private Server",
    Callback = function()
        loadstring(game:HttpGet("https://rawscripts.net/raw/Universal-Script-Free-Private-Server-Universal-Joshzz-56303"))()
        WindUI:Notify({
            Title = "Private Server",
            Content = "Moving",
            Duration = 2
        })
    end
})


MainSection:Button({
    Title = "Show Stats",
    Description = "Display your Money, Rebirths, Summits, etc.",
    Callback = function()
        local player = game.Players.LocalPlayer
        local leaderstats = player:FindFirstChild("leaderstats")
        local content = ""

        if leaderstats then
            for _, stat in pairs(leaderstats:GetChildren()) do
                content = content .. stat.Name .. ": " .. tostring(stat.Value) .. "\n"
            end
        else
            content = "No leaderstats found for this player."
        end

        WindUI:Notify({
            Title = "📊 Your Stats",
            Content = content,
            Duration = 6
        })
    end
})

MainSection:Button({
    Title = "Toggle Complete Void",
    Description = "Hide everything except your character (terrain, map, lighting, effects gone)",
    Callback = function()
        local Players = game:GetService("Players")
        local Workspace = game:GetService("Workspace")
        local Lighting = game:GetService("Lighting")
        local LocalPlayer = Players.LocalPlayer

        _G.VoidMode = not _G.VoidMode
        _G._ModifiedObjects = _G._ModifiedObjects or {}

        local function markModified(inst, key, val)
            if not _G._ModifiedObjects[inst] then _G._ModifiedObjects[inst] = {} end
            _G._ModifiedObjects[inst][key] = val
        end

        local function hideAll()
            -- Hide terrain completely
            if Workspace:FindFirstChildOfClass("Terrain") then
                local terrain = Workspace:FindFirstChildOfClass("Terrain")
                pcall(function() terrain:Clear() end)
                pcall(function() terrain.Transparency = 1 end)
            end

            -- Hide all parts except character
            for _, obj in ipairs(Workspace:GetDescendants()) do
                if obj:IsA("BasePart") and not obj:IsDescendantOf(LocalPlayer.Character) then
                    markModified(obj, "Transparency", obj.Transparency)
                    markModified(obj, "CanCollide", obj.CanCollide)
                    obj.Transparency = 1
                    obj.CanCollide = false
                elseif obj:IsA("ParticleEmitter") or obj:IsA("Trail") or obj:IsA("Beam") then
                    markModified(obj, "Enabled", obj.Enabled)
                    obj.Enabled = false
                elseif obj:IsA("Decal") or obj:IsA("Texture") then
                    markModified(obj, "Transparency", obj.Transparency)
                    obj.Transparency = 1
                elseif obj:IsA("Sound") then
                    markModified(obj, "Volume", obj.Volume)
                    obj.Volume = 0
                    obj:Stop()
                end
            end

            -- Clear environment visuals
            for _, eff in ipairs(Lighting:GetChildren()) do
                markModified(eff, "Parent", eff.Parent)
                eff.Parent = nil
            end

            -- Darken lighting to void black
            Lighting.Brightness = 0
            Lighting.ClockTime = 0
            Lighting.FogEnd = 0
            Lighting.Ambient = Color3.new(0,0,0)

            -- Listen for new parts and auto-hide
            if not _G._VoidConn then
                _G._VoidConn = Workspace.DescendantAdded:Connect(function(d)
                    task.defer(function()
                        if _G.VoidMode and d and d.Parent then
                            pcall(function()
                                if d:IsA("BasePart") and not d:IsDescendantOf(LocalPlayer.Character) then
                                    d.Transparency = 1
                                    d.CanCollide = false
                                end
                            end)
                        end
                    end)
                end)
            end
        end

        local function restoreAll()
            if _G._VoidConn then
                _G._VoidConn:Disconnect()
                _G._VoidConn = nil
            end

            for inst, props in pairs(_G._ModifiedObjects) do
                if inst and inst.Parent then
                    for k, v in pairs(props) do
                        pcall(function() inst[k] = v end)
                    end
                end
            end

            _G._ModifiedObjects = {}
            -- Restore basic lighting
            Lighting.Brightness = 2
            Lighting.FogEnd = 100000
            Lighting.Ambient = Color3.new(1,1,1)
        end

        if _G.VoidMode then
            hideAll()
        else
            restoreAll()
        end
    end
})




MainSection:Toggle({
    Title = "Auto Summit Mount Limau",
    Description = "Teleports to Summit repeatedly (shows loop count)",
    Default = false,
    Callback = function(v)
        if autoFarmSpeedThread then
            task.cancel(autoFarmSpeedThread)
            autoFarmSpeedThread = nil
        end

        if v then
            local loopCount = 0

            autoFarmSpeedThread = task.spawn(function()
                while task.wait(2) do
                    if player.Character and player.Character:FindFirstChild("HumanoidRootPart") then
                    pcall(function()
                        player.Character.HumanoidRootPart.CFrame = CFrame.new(1527, 2589, -987)
						local player = game.Players.LocalPlayer
						local leaderstats = player:FindFirstChild("leaderstats")
						local content = ""

						if leaderstats then
							for _, stat in pairs(leaderstats:GetChildren()) do
								content = content .. stat.Name .. ": " .. tostring(stat.Value) .. "\n"
							end
						else
							content = "No leaderstats found for this player."
						end
                        loopCount = (loopCount or 0) + 1
                        if loopCount % 20 == 0 then -- show every 20 loops to avoid spam
                            WindUI:Notify({
                                Title = "📊 Your Stats",
                                Content = content,
                                Duration = 2
                            })
                        end
                    end)
                    end
                end
            end)
        else
        end
    end
})

MainSection:Toggle({
    Title = "Auto Summit Mount Aneh",
    Description = "Teleports based on current checkpoint stat (loops automatically)",
    Default = false,
    Callback = function(v)
        if autoMountAnehThread then
            task.cancel(autoMountAnehThread)
            autoMountAnehThread = nil
        end

        if v then
            local player = game.Players.LocalPlayer
            local loopCount = 0

            local teleports = {
                [0] = CFrame.new(-76, 527, 936),   -- checkpoint 0
                [1] = CFrame.new(-91, 526, 892),   -- checkpoint 1
                [2] = CFrame.new(-22, 597, 505),   -- checkpoint 2
                [3] = CFrame.new(473, 604, 444),   -- checkpoint 3
                [4] = CFrame.new(1170, 649, 668),  -- checkpoint 4
                [5] = CFrame.new(2124, 790, 1024), -- checkpoint 5
                [6] = CFrame.new(2727, 917, 1194), -- checkpoint 6
                [7] = CFrame.new(3449, 1312, 1772),-- checkpoint 7
                [8] = CFrame.new(3162, 1615, 2780) -- finish
            }

            local maxCheckpoint = 8


            autoMountAnehThread = task.spawn(function()
                while task.wait(2) do
                    if player.Character and player.Character:FindFirstChild("HumanoidRootPart") then
                    pcall(function()
                        local hrp = player.Character.HumanoidRootPart
                        local leaderstats = player:FindFirstChild("leaderstats")

                        local currentCheckpoint = 0

                        -- 🧭 Read current checkpoint stat safely
                        if leaderstats then
                            local checkpointStat = leaderstats:FindFirstChild("checkpoint") or leaderstats:FindFirstChild("Checkpoint")
                            if checkpointStat then
                                currentCheckpoint = tonumber(checkpointStat.Value) or 0
                            end
                        end

                        -- 🧩 Calculate next checkpoint
                        local nextCheckpoint = currentCheckpoint + 1
                        if nextCheckpoint > maxCheckpoint then
                            nextCheckpoint = 0
                        end

                        -- 🚀 Teleport to next checkpoint
                        if teleports[nextCheckpoint] then
                            hrp.CFrame = teleports[nextCheckpoint]
                            
                        else
                            WindUI:Notify({
                                Title = "Error",
                                Content = "Invalid checkpoint index: " .. tostring(nextCheckpoint),
                                Duration = 2
                            })
                        end

                        loopCount = (loopCount or 0) + 1

                        -- 📊 Show stats every 20 loops
                        if loopCount % 20 == 0 then
                            local content = ""
                            if leaderstats then
                                for _, stat in pairs(leaderstats:GetChildren()) do
                                    content = content .. stat.Name .. ": " .. tostring(stat.Value) .. "\n"
                                end
                            else
                                content = "No leaderstats found."
                            end
                            WindUI:Notify({
                                Title = "📊 Your Stats",
                                Content = content,
                                Duration = 3
                            })
                        end
                    end)
                    end
                end
            end)
        else
        end
    end
})

MainSection:Toggle({
    Title = "Auto Summit Mount Botak",
    Description = "Teleports to the next Stage based on your current Stage stat",
    Default = false,
    Callback = function(v)
        if autoMountBotakThread then
            task.cancel(autoMountBotakThread)
            autoMountBotakThread = nil
        end

        if v then
            local player = game.Players.LocalPlayer
            local loopCount = 0

            -- Stage 1–17 coordinates
            local teleports = {
                [1]  = CFrame.new(456, 315, -629),
                [2]  = CFrame.new(625, 414, -94),
                [3]  = CFrame.new(584, 463, 249),
                [4]  = CFrame.new(557, 504, 465),
                [5]  = CFrame.new(287, 620, 818),
                [6]  = CFrame.new(198, 777, 582),
                [7]  = CFrame.new(50, 1033, -399),
                [8]  = CFrame.new(-243, 1176, -785),
                [9]  = CFrame.new(-117, 1185, -1119),
                [10] = CFrame.new(203, 1285, -1510),
                [11] = CFrame.new(733, 1398, -1596),
                [12] = CFrame.new(739, 1345, -835),
                [13] = CFrame.new(758, 1309, -360),
                [14] = CFrame.new(1109, 1643, 381),
                [15] = CFrame.new(1438, 1747, 526),
                [16] = CFrame.new(1731, 1754, 472),
                [17] = CFrame.new(1913, 2057, -345)
            }

            local maxStage = 17


            autoMountBotakThread = task.spawn(function()
                while task.wait(2) do
                    if player.Character and player.Character:FindFirstChild("HumanoidRootPart") then
                    pcall(function()
                        local hrp = player.Character.HumanoidRootPart
                        local leaderstats = player:FindFirstChild("leaderstats")
                        if not leaderstats then return end

                        local stageStat = leaderstats:FindFirstChild("Stage")
                        if not stageStat then return end

                        local currentStage = tonumber(stageStat.Value) or 0

                        -- Calculate next stage (wrap to 1 after 17)
                        local nextStage = currentStage + 1
                        if nextStage > maxStage then
                            nextStage = 1
                        end

                        -- Teleport to next stage
                        local target = teleports[nextStage]
                        if target then
                            hrp.CFrame = target
                            WindUI:Notify({
                                Title = "Teleporting...",
                                Content = "Moved to Stage " .. tostring(nextStage),
                                Duration = 2
                            })
                        else
                            WindUI:Notify({
                                Title = "Error",
                                Content = "No coordinate for Stage " .. tostring(nextStage),
                                Duration = 2
                            })
                        end

                        loopCount = (loopCount or 0) + 1

                        -- Show stats every 20 loops
                        if loopCount % 20 == 0 then
                            local content = ""
                            for _, stat in pairs(leaderstats:GetChildren()) do
                                content = content .. stat.Name .. ": " .. tostring(stat.Value) .. "\n"
                            end
                            WindUI:Notify({
                                Title = "📊 Your Stats",
                                Content = content,
                                Duration = 3
                            })
                        end
                    end)
                    end
                end
            end)
        else
        end
    end
})






MainSection:Toggle({
    Title = "Auto Farm Gems",
    Description = "Collects Gems",
    Default = false,
    Callback = function(v)
        if autoFarmGemsThread then
            task.cancel(autoFarmGemsThread)
            autoFarmGemsThread = nil
        end
        
        if v then
            autoFarmGemsThread = task.spawn(function()
                while task.wait(0.01) do
                    pcall(function()
                        local orbEvent = ReplicatedStorage.rEvents.orbEvent
                        orbEvent:FireServer("collectOrb", "Gem", "City")
                    end)
                end
            end)
        end
    end
})

MainSection:Toggle({
    Title = "Auto Farm XP-Level",
    Description = "Collects Yellow Orbs",
    Default = false,
    Callback = function(v)
        if autoFarmXPThread then
            task.cancel(autoFarmXPThread)
            autoFarmXPThread = nil
        end
        
        if v then
            autoFarmXPThread = task.spawn(function()
                while task.wait(0.01) do
                    pcall(function()
                        local orbEvent = ReplicatedStorage.rEvents.orbEvent
                        orbEvent:FireServer("collectOrb", "Yellow Orb", "City")
                    end)
                end
            end)
        end
    end
})

MainSection:Toggle({
    Title = "Auto Rebirth",
    Description = "Auto Rebirth",
    Default = false,
    Callback = function(v)
        if autoRebirthThread then
            pcall(function()
                task.cancel(autoRebirthThread)
            end)
            autoRebirthThread = nil
        end
        
        if v then
            autoRebirthThread = task.spawn(function()
                while task.wait(0.01) do
                    if not autoRebirthThread then break end
                    pcall(function()
                        local rebirthEvent = ReplicatedStorage.rEvents.rebirthEvent
                        rebirthEvent:FireServer("rebirthRequest")
                    end)
                end
            end)
        end
    end
})


end

do
local FishTab = Window:Tab({
    Title = "Fishing",
    Icon = "home"
})


local FishSection = FishTab:Section({
    Title = "Menu"
})

-- Auto Sell buttons
FishSection:Button({
    Title = "Sell All",
    Description = "Sell all fish",
    Callback = function()
        pcall(function()
				local RFSellAllItems = ReplicatedStorage.Packages._Index["sleitnick_net@0.2.0"].net["RF/SellAllItems"]
                RFSellAllItems:InvokeServer()
            end)
        WindUI:Notify({
            Title = "Process",
            Content = "Selling All Fish",
            Duration = 2
        })
    end
})




local delayBetweenSteps = 2 -- adjust delay between fishing steps
-- autoFishingThread declared at top level

FishSection:Toggle({
    Title = "Auto Fishing",
    Description = "Automatically perform fishing steps in loop",
    Default = false,
    Callback = function(v)
        -- fetch remotes once
        local Net = ReplicatedStorage:WaitForChild("Packages")
            :WaitForChild("_Index")
            :WaitForChild("sleitnick_net@0.2.0")
            :WaitForChild("net")

        local RF_ChargeFishingRod = Net:WaitForChild("RF/ChargeFishingRod")
        local RF_RequestFishingMinigameStarted = Net:WaitForChild("RF/RequestFishingMinigameStarted")
        local RE_FishingCompleted = Net:WaitForChild("RE/FishingCompleted")

        -- stop previous thread if toggle turned off
        if autoFishingThread then
            task.cancel(autoFishingThread)
            autoFishingThread = nil
        end

        if v then
            autoFishingThread = task.spawn(function()
                while true do
                    pcall(function()
                        -- ✅ Step 1: Charge Fishing Rod
						local args1 = {1759600647.429451}
						RF_ChargeFishingRod:InvokeServer()

                        task.wait(0.27)

                        -- ✅ Step 2: Start Fishing Minigame
                        local args2 = {-1.233184814453125, 0.9544006849697018,tick()}
						RF_RequestFishingMinigameStarted:InvokeServer(unpack(args2))

                        task.wait(delayBetweenSteps)

                        -- ✅ Step 3: Complete Fishing
                        RE_FishingCompleted:FireServer()

						

                       
                    end)

                    if not autoFishingThread then break end
                end
            end)

        else
        end
    end
})

FishSection:Button({
    Title = "🕵️ Sniff Al Remotes 2 (Fishing)",
    Description = "Log all remote calls while fishing to find the right one.",
    Callback = function()
        local ReplicatedStorage = game:GetService("ReplicatedStorage")
        local HttpService = game:GetService("HttpService")
        local Players = game:GetService("Players")
        local LocalPlayer = Players.LocalPlayer

        WindUI:Notify({
            Title = "🕵️ Remote Sniffer",
            Content = "Started sniffing! Try charging and throwing your rod.",
            Duration = 5
        })

        -- Safe event connect
        local function safeConnect(remote)
            if remote:IsA("RemoteEvent") then
                remote.OnClientEvent:Connect(function(...)
                    WindUI:Notify({
                        Title = "📡 RemoteEvent Triggered",
                        Content = remote:GetFullName() .. "\nArgs: " .. HttpService:JSONEncode({...}),
                        Duration = 4
                    })
                end)
            elseif remote:IsA("RemoteFunction") then
                local old = remote.InvokeServer
                remote.InvokeServer = function(self, ...)
                    WindUI:Notify({
                        Title = "⚙️ RemoteFunction Invoked",
                        Content = self:GetFullName() .. "\nArgs: " .. HttpService:JSONEncode({...}),
                        Duration = 4
                    })
                    return old(self, ...)
                end
            end
        end

        -- Hook every remote in ReplicatedStorage
        for _, v in ipairs(ReplicatedStorage:GetDescendants()) do
            if v:IsA("RemoteEvent") or v:IsA("RemoteFunction") then
                safeConnect(v)
            end
        end

        WindUI:Notify({
            Title = "✅ Remote Sniffer Active",
            Content = "Sniffing all remotes under ReplicatedStorage...",
            Duration = 5
        })
    end
})



FishSection:Button({
    Title = "🎣 Auto Amazing Charge",
    Description = "Automatically casts when charge ≥ 0.9 for guaranteed Amazing throws.",
    Callback = function()
        local ReplicatedStorage = game:GetService("ReplicatedStorage")
        local RunService = game:GetService("RunService")

        -- ✅ Load required modules
        local Net = ReplicatedStorage:WaitForChild("Packages")
            :WaitForChild("_Index")
            :WaitForChild("sleitnick_net@0.2.0")
            :WaitForChild("net")

        local RF_RequestFishingMinigameStarted = Net:WaitForChild("RF/RequestFishingMinigameStarted")
        local FishingController = require(ReplicatedStorage.Controllers.FishingController)

        -- 🧠 State
        local autoAmazing = not _G.AutoAmazingActive
        _G.AutoAmazingActive = autoAmazing

        if not autoAmazing then
            return
        end


        local debounce = false

        -- Try to hook into UpdateChargeState
        local oldUpdate = FishingController.UpdateChargeState
        FishingController.UpdateChargeState = function(self, dt, ...)
            local result = oldUpdate(self, dt, ...)

            if not _G.AutoAmazingActive then
                return result
            end

            local power = 0
            pcall(function()
                power = self:_getPower() or 0
            end)

            if not debounce and power >= 0.9 then
                debounce = true

                WindUI:Notify({
                    Title = "🌟 Auto Cast Triggered!",
                    Content = string.format("Power: %.2f — Casting now!", power),
                    Duration = 2
                })

                -- Call the remote to cast
                pcall(function()
                    local args2 = {-1.233184814453125, 0.9544006849697018, tick()}
                    RF_RequestFishingMinigameStarted:InvokeServer(unpack(args2))
                end)

                task.delay(2, function()
                    debounce = false
                end)
            end

            return result
        end
    end
})





FishSection:Button({
    Title = "Add Friend All",
    Description = "Add all players in the server as friends",
    Callback = function()
        local Players = game:GetService("Players")
        local LocalPlayer = Players.LocalPlayer

        for _, player in pairs(Players:GetPlayers()) do
            if player ~= LocalPlayer then
                pcall(function()
                    LocalPlayer:RequestFriendship(player)
                end)
            end
        end

        WindUI:Notify({
            Title = "Process Complete",
            Content = "Sent friend requests to all players!",
            Duration = 2
        })
    end
})

FishSection:Button({
    Title = "Teleport Sisipus",
    Description = "Teleport Sisipus",
    Callback = function()
        local player = game:GetService("Players").LocalPlayer
        if player and player.Character and player.Character:FindFirstChild("HumanoidRootPart") then
            player.Character.HumanoidRootPart.CFrame = CFrame.new(-3697,-135,-1009)
            WindUI:Notify({
                Title = "Process Complete",
                Content = "Teleported to Sisipus",
                Duration = 2
            })
        else
            WindUI:Notify({
                Title = "Error",
                Content = "Character not found!",
                Duration = 2
            })
        end
    end
})





end

do
local WeatherTab = Window:Tab({
    Title = "Weather",
    Icon = "egg"
})

local WeatherSection = WeatherTab:Section({
    Title = "Weather Selection"
})

-- Weather buttons
WeatherSection:Button({
    Title = "Storm",
    Description = "Select Storm",
    Callback = function()
        local RFPurchaseWeatherEvent = ReplicatedStorage.Packages._Index["sleitnick_net@0.2.0"].net["RF/PurchaseWeatherEvent"]
		weather = "Storm"
        RFPurchaseWeatherEvent:InvokeServer(weather)
        WindUI:Notify({
            Title = "Storm",
            Content = "Storm",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Cloudy",
    Description = "Select Cloudy",
    Callback = function()
        local RFPurchaseWeatherEvent = ReplicatedStorage.Packages._Index["sleitnick_net@0.2.0"].net["RF/PurchaseWeatherEvent"]
		weather = "Cloudy"
        RFPurchaseWeatherEvent:InvokeServer(weather)
        WindUI:Notify({
            Title = "Cloudy",
            Content = "Cloudy",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Wind",
    Description = "Select Wind",
    Callback = function()
        local RFPurchaseWeatherEvent = ReplicatedStorage.Packages._Index["sleitnick_net@0.2.0"].net["RF/PurchaseWeatherEvent"]
		weather = "Wind"
        RFPurchaseWeatherEvent:InvokeServer(weather)
        WindUI:Notify({
            Title = "Wind",
            Content = "Wind",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Yellow Crystal",
    Description = "Select Yellow Crystal",
    Callback = function()
        selectedEgg = "Yellow Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Yellow Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Lightning Crystal",
    Description = "Select Lightning Crystal",
    Callback = function()
        selectedEgg = "Lightning Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Lightning Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Snow Crystal",
    Description = "Select Snow Crystal",
    Callback = function()
        selectedEgg = "Snow Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Snow Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Lava Crystal",
    Description = "Select Lava Crystal",
    Callback = function()
        selectedEgg = "Lava Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Lava Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Inferno Crystal",
    Description = "Select Inferno Crystal",
    Callback = function()
        selectedEgg = "Inferno Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Inferno Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Electro Legends Crystal",
    Description = "Select Electro Legends Crystal",
    Callback = function()
        selectedEgg = "Electro Legends Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Electro Legends Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Button({
    Title = "Jungle Crystal",
    Description = "Select Jungle Crystal",
    Callback = function()
        selectedEgg = "Jungle Crystal"
        WindUI:Notify({
            Title = "Egg Selected",
            Content = "Selected: Jungle Crystal",
            Duration = 2
        })
    end
})

WeatherSection:Toggle({
    Title = "Auto Buy Selected Egg",
    Description = "Currently: " .. selectedEgg,
    Default = false,
    Callback = function(v)
        if autoEggThread then
            pcall(function()
                task.cancel(autoEggThread)
            end)
            autoEggThread = nil
        end
        
        if v then
            autoEggThread = task.spawn(function()
                while task.wait(0.01) do
                    if not autoEggThread then break end
                    pcall(function()
                        local openCrystalRemote = ReplicatedStorage.rEvents.openCrystalRemote
                        openCrystalRemote:InvokeServer("openCrystal", selectedEgg)
                    end)
                end
            end)
        end
    end
})


end

do
local MovementTab = Window:Tab({
    Title = "Movement",
    Icon = "wind"
})

local MovementSection = MovementTab:Section({
    Title = "Flight"
})

local flySpeed = 50
local flyControl = {f = 0, b = 0, l = 0, r = 0}
local flyConnection
local bodyVelocity
local bodyGyro

local function startFly()
    local humanoidRootPart = character:FindFirstChild("HumanoidRootPart")
    if not humanoidRootPart then return end
    
    bodyVelocity = Instance.new("BodyVelocity")
    bodyVelocity.Velocity = Vector3.new(0, 0, 0)
    bodyVelocity.MaxForce = Vector3.new(9e9, 9e9, 9e9)
    bodyVelocity.Parent = humanoidRootPart
    
    bodyGyro = Instance.new("BodyGyro")
    bodyGyro.MaxTorque = Vector3.new(9e9, 9e9, 9e9)
    bodyGyro.CFrame = humanoidRootPart.CFrame
    bodyGyro.Parent = humanoidRootPart
    
    flyConnection = RunService.Heartbeat:Connect(function()
        if not flyEnabled then return end
        
        local camera = workspace.CurrentCamera
        local moveDirection = Vector3.new(
            flyControl.r - flyControl.l,
            0,
            flyControl.f - flyControl.b
        )
        
        if moveDirection:Dot(moveDirection) > 0 then
            moveDirection = moveDirection.Unit
        end
        
        local velocity = (camera.CFrame.RightVector * moveDirection.X + camera.CFrame.LookVector * moveDirection.Z) * flySpeed
        bodyVelocity.Velocity = velocity
        bodyGyro.CFrame = camera.CFrame
    end)
end

stopFly = function()
    if bodyVelocity then bodyVelocity:Destroy() bodyVelocity = nil end
    if bodyGyro then bodyGyro:Destroy() bodyGyro = nil end
    if flyConnection then flyConnection:Disconnect() flyConnection = nil end
    flyControl = {f = 0, b = 0, l = 0, r = 0}
end

UserInputService.InputBegan:Connect(function(input, gameProcessed)
    if gameProcessed or not flyEnabled then return end
    
    if input.KeyCode == Enum.KeyCode.W then
        flyControl.f = 1
    elseif input.KeyCode == Enum.KeyCode.S then
        flyControl.b = 1
    elseif input.KeyCode == Enum.KeyCode.A then
        flyControl.l = 1
    elseif input.KeyCode == Enum.KeyCode.D then
        flyControl.r = 1
    end
end)

UserInputService.InputEnded:Connect(function(input)
    if not flyEnabled then return end
    
    if input.KeyCode == Enum.KeyCode.W then
        flyControl.f = 0
    elseif input.KeyCode == Enum.KeyCode.S then
        flyControl.b = 0
    elseif input.KeyCode == Enum.KeyCode.A then
        flyControl.l = 0
    elseif input.KeyCode == Enum.KeyCode.D then
        flyControl.r = 0
    end
end)

MovementSection:Toggle({
    Title = "Fly",
    Description = "Enable flight with WASD",
    Default = false,
    Callback = function(v)
        flyEnabled = v
        if flyEnabled then
            startFly()
        else
            stopFly()
        end
    end
})

local noFallEnabled = false
local fallConnection

local function enableNoFall()
    if fallConnection then fallConnection:Disconnect() end
    if not humanoid then return end

    fallConnection = humanoid.StateChanged:Connect(function(_, newState)
        if noFallEnabled and (newState == Enum.HumanoidStateType.Freefall or newState == Enum.HumanoidStateType.Landed) then
            -- Stop any possible fall damage
            -- task.wait(0.1)
            -- humanoid:ChangeState(Enum.HumanoidStateType.Jumping)
			humanoid:SetStateEnabled(Enum.HumanoidStateType.Freefall, false)
            humanoid:SetStateEnabled(Enum.HumanoidStateType.Landed, false)
        end
    end)
end

local function disableNoFall()
    if fallConnection then
        fallConnection:Disconnect()
        fallConnection = nil
    end
end

MovementSection:Toggle({
    Title = "No Fall Damage",
    Description = "Prevents taking damage after falling",
    Default = false,
    Callback = function(v)
        noFallEnabled = v
        if v then
            enableNoFall()
        else
            disableNoFall()
        end
    end
})


end

do
local DeveloperTab = Window:Tab({
    Title = "Developer",
    Icon = "code"
})

local DeveloperSection = DeveloperTab:Section({
    Title = "Game Code Extractor"
})

local function runCodeDump(copyClipboard)
    local decompileFunc = decompile or (getscriptbytecode and decompile) or nil
    local writeFileFunc = writefile or nil
    local appendFileFunc = appendfile or nil
    local setClipboardFunc = setclipboard or toclipboard or nil
    local MarketplaceService = game:GetService("MarketplaceService")

    local gameName = "Game_" .. tostring(game.PlaceId)
    pcall(function()
        local info = MarketplaceService:GetProductInfo(game.PlaceId)
        if info and info.Name then
            gameName = info.Name:gsub("[^%w%s%-_]", "")
        end
    end)

    local sanitized = gameName:gsub("%s+", "_")
    local fileName = string.format("%s_%d_code_dump.lua", sanitized, game.PlaceId)

    WindUI:Notify({
        Title = "Code Dumper",
        Content = "Scanning game for scripts...",
        Duration = 3
    })

    local targetContainers = {
        ReplicatedStorage,
        game:GetService("ReplicatedFirst"),
        game:GetService("StarterGui"),
        game:GetService("StarterPlayer"),
        game:GetService("Lighting"),
        workspace
    }

    if player then
        local ps = player:FindFirstChildOfClass("PlayerScripts") or player:FindFirstChild("PlayerScripts")
        if ps then table.insert(targetContainers, ps) end
        local pg = player:FindFirstChildOfClass("PlayerGui") or player:FindFirstChild("PlayerGui")
        if pg then table.insert(targetContainers, pg) end
        local bp = player:FindFirstChildOfClass("Backpack") or player:FindFirstChild("Backpack")
        if bp then table.insert(targetContainers, bp) end
        if player.Character then table.insert(targetContainers, player.Character) end
    end

    local scriptList = {}
    local visited = {}

    for _, container in ipairs(targetContainers) do
        if container and not visited[container] then
            visited[container] = true
            local descendants = {}
            pcall(function() descendants = container:GetDescendants() end)
            for _, obj in ipairs(descendants) do
                if not visited[obj] then
                    visited[obj] = true
                    local isScript = false
                    pcall(function()
                        if obj:IsA("LocalScript") or obj:IsA("ModuleScript") then
                            isScript = true
                        elseif obj:IsA("Script") and pcall(function() return obj.RunContext end) and obj.RunContext == Enum.RunContext.Client then
                            isScript = true
                        end
                    end)
                    if isScript then
                        table.insert(scriptList, obj)
                    end
                end
            end
        end
    end

    local total = #scriptList
    if total == 0 then
        WindUI:Notify({
            Title = "Code Dumper",
            Content = "No client scripts found.",
            Duration = 3
        })
        return
    end

    WindUI:Notify({
        Title = "Code Dumper",
        Content = string.format("Found %d scripts! Dumping...", total),
        Duration = 3
    })

    local dateStr = os.date("%Y-%m-%d %H:%M:%S")
    local header = string.format([[-- ==============================================================================
-- GAME CODE DUMP: %s
-- Place ID: %d | Place Version: %d
-- Generated: %s | Total Scripts: %d
-- ==============================================================================

]], gameName, game.PlaceId, game.PlaceVersion, dateStr, total)

    if writeFileFunc then
        pcall(function() writeFileFunc(fileName, header) end)
    end

    local buffer = { header }
    local count = 0

    task.spawn(function()
        for i, scr in ipairs(scriptList) do
            local path = "Unknown"
            local class = scr.ClassName or "Script"
            pcall(function() path = scr:GetFullName() end)

            local src = "-- [Decompilation unavailable]"
            if decompileFunc then
                local s, res = pcall(decompileFunc, scr)
                if s and type(res) == "string" and #res > 0 then
                    src = res
                end
            end
            if src == "-- [Decompilation unavailable]" then
                pcall(function()
                    if scr.Source and #scr.Source > 0 then
                        src = scr.Source
                    end
                end)
            end

            local block = string.format("\n-- [%d/%d] [%s] %s\n%s\n\n", i, total, class, path, src)
            if appendFileFunc then
                pcall(function() appendFileFunc(fileName, block) end)
            end
            table.insert(buffer, block)
            count = count + 1

            if i % 5 == 0 then
                task.wait()
            end
        end

        if writeFileFunc and not appendFileFunc then
            pcall(function() writeFileFunc(fileName, table.concat(buffer, "")) end)
        end

        if copyClipboard and setClipboardFunc then
            setClipboardFunc(table.concat(buffer, ""))
            WindUI:Notify({
                Title = "Code Dumper",
                Content = string.format("Copied all %d scripts to clipboard!", count),
                Duration = 4
            })
        end

        if writeFileFunc then
            WindUI:Notify({
                Title = "Code Dumper Complete",
                Content = string.format("Saved %d scripts to workspace/%s", count, fileName),
                Duration = 5
            })
        else
            WindUI:Notify({
                Title = "Code Dumper Complete",
                Content = string.format("Dumped %d scripts (Console / Buffer)", count),
                Duration = 5
            })
        end
    end)
end

DeveloperSection:Button({
    Title = "Dump All Game Code to File",
    Description = "Decompiles all LocalScripts & ModuleScripts into one .lua file",
    Callback = function()
        runCodeDump(false)
    end
})

DeveloperSection:Button({
    Title = "Dump & Copy to Clipboard",
    Description = "Dumps all game code and copies it to your clipboard",
    Callback = function()
        runCodeDump(true)
    end
})

-- ============================================================
-- VIOLENCE DISTRICT SUITE
-- Features: Auto Repair, Perfect Skillcheck, Killer ESP,
-- Generator ESP, Auto Pallet Stun, Auto Save Survivor,
-- Auto Aim, Auto Parry.
-- ============================================================


end

local ViolenceTab = nil
local V_ESPSection = nil
local V_SurvivorEXSection = nil
local V_TestLabSection = nil
local V_ObjectiveSection = nil
local V_CombatSection = nil
local V_RescueSection = nil
local V_RoleSection = nil
local V_ServerRemotesSection = nil
local V_KillerSection = nil

-- Shared Cross-Block Entity Detection, Roles & Navigation State
-- v1.50: weak keys. The table is keyed by CHARACTER, so a strong table kept the
-- characters of every finished match alive for the rest of the session (one player
-- model + its highlights per match). The entries are pruned when the ESP runs, but
-- while the ESP is off nothing pruned them.
local trackedSurvivors = setmetatable({}, { __mode = "k" })
-- v1.50: forward declaration. The "completed generators" blacklist used to be declared
-- far below the match/character reset handler, so the handler could NOT clear it. The
-- table therefore kept a strong reference to every generator instance of every
-- finished match (the map is rebuilt every match) - one leaked map per match.
local completedGenerators = {}
-- v1.50: "who owns the repair session right now".
-- The three repair features (plain "Auto Repair Generator", "Underground Ghost Repair"
-- and "Underground Repair Generator EX") all drive the SAME character. When two of them
-- ran at the same time they fought over the character: each one teleported the
-- character to ITS generator several times per second, each one fired its own
-- RepairEvent and each one toggled the HRP's Anchored flag. The server threw both
-- sessions away, the character jittered between two generators and the client burned
-- ~8 position writes + 4 remote fires per second for nothing (this is the "heavy loop"
-- that made the client crawl and eventually crash).
-- Exactly ONE repair feature may own the character at a time. The token expires on
-- its own, so a feature that dies without releasing it can never block the others.
local repairOwnerToken = nil
local repairOwnerExpiry = 0
local function claimRepairOwner(owner, ttl)
    local now = tick()
    if repairOwnerToken and repairOwnerToken ~= owner and now < repairOwnerExpiry then
        return false
    end
    repairOwnerToken = owner
    repairOwnerExpiry = now + (ttl or 2.5)
    return true
end
local function releaseRepairOwner(owner)
    if repairOwnerToken == owner then
        repairOwnerToken = nil
        repairOwnerExpiry = 0
    end
end
local isEntityInLobbyOrSpectating = nil
local isCharacterKnocked = nil
local isCharacterHooked = nil
local isCharacterSurvivor = nil
local isCharacterKiller = nil
local getKiller = nil
local isPlayerKiller = nil
local isKillerCarrying = nil
local isKillerStunnedOrLocked = nil
local isSurvivorParryingOrShielded = nil
local updateKillerAim = nil
local cleanSurvivorESP = nil
local isValidCharacter = nil
local checkWallCollision = nil
local startTravelNoClip = nil
local stopTravelNoClip = nil
local computeSmartWaypoints = nil
local autoCatchEXEnabled = false
local exFailPauseDuration = 2
local exFailPauseActive = false
local exPostKnockWaitDuration = 3
local exPostKnockPauseActive = false
local ghostRepairEXEnabled = false
local ghostRepairEXSession = 0
-- Forward declaration: the Survivor role auto-apply has to be able to switch
-- "Auto Return to Surface" back ON even though the toggle lives further down.
local ghostAutoReturn = true
local currentGhostEXPoint = nil
local currentGhostEXModel = nil
local ghostEXHoldPos = nil
local stopGhostRepairEX = nil
local vdESPState = {
    killerToggle = nil,
    genToggle = nil,
    survivorToggle = nil,
    hookToggle = nil,
    ghostRepairEXToggle = nil,
    autoReturnSurfaceToggle = nil,
    autoRoleESPEnabled = true,
    autoSurvivorEXEnabled = true,
    autoKillerEXEnabled = true,
    autoCatchToggle = nil,
    autoCatchEXToggle = nil,
    hookESPEnabled = false,
    cleanHookESP = nil,
    lastAppliedRole = nil,
    lastAppliedEXRole = nil,
    lastAppliedKillerRole = nil,
    matchActiveRole = nil,
    matchFinishedHandled = false,
    matchStartTime = 0,
    killerSawLivingSurvivor = false,
    killerNoSurvivorsSince = 0,
    autoFleeEnabled = false,
    autoFleeDistance = 100,
    autoFleeMode = "Underground In-Place (D12/S17)",
    autoFleeSinkDepth = 12.0,
    autoFleeSinkSpeed = 17.0,
    autoFleeSurfaceSpeed = 15.0,
    autoFleeSurfaceDelayMs = 30,
    autoFleeSession = 0,
    autoFleePauseUntil = 0,
    autoFleeBlocking = false,
    autoFleeHoldPos = nil,
    autoFleeToggle = nil,
    fleeKnockEXEnabled = false,
    fleeKnockEXSession = 0,
    fleeKnockEXBlocking = false,
    fleeKnockHoldPos = nil,
    fleeKnockEXToggle = nil,
    rescueEXEnabled = false,
    rescueEXSession = 0,
    rescueEXHoldPos = nil,
    rescueEXPaused = false,
    rescueEXWantsPriority = false,
    rescueEXSafeDist = 100,
    rescueEXToggle = nil,
    ghostEXPaused = false,
    autoLeverEXEnabled = false,
    autoLeverEXSession = 0,
    autoLeverEXHoldPos = nil,
    autoLeverEXPaused = false,
    autoLeverEXWantsPriority = false,
    autoLeverEXToggle = nil,
    autoExitEXEnabled = false,
    autoExitEXToggle = nil,
    isLocalCaptured = nil,
    setMovementBypass = nil,
    microTransitTo = nil,
    findFloorYBelow = nil,
    findFurthestSafeGround = nil,
    computeGenUndergroundPoint = nil,
    buildMapRayParams = nil,
    bigJumpTimestamps = {},
    lastServerAnchorTick = 0,
    lastACAnchorTick = 0,
    transitMonitoringAnchor = false,
    testUndergroundEnabled = false,
    testUndergroundSpeed = 20,
    testUndergroundDepth = 7.0,
    testUndergroundSession = 0,
    testUndergroundHoldPos = nil,
    testUndergroundToggle = nil,
    testHonestAnchorMode = false,
    testAnchorCount = 0,
    testACAnchorCount = 0,
    testRollbackCount = 0,
    testHUDEnabled = false,
    testLabStatus = "IDLE",
    testBurstReport = "None",
    unlockCameraAndMovement = nil,
    stopGhostRepair = nil,
    resolveGeneratorInstance = nil,
    ghostDepthOffset = 3.2,
    safeTeleportStep = 3.5,
    fireDisableCollision = nil,
    fireEnableCollision = nil,
    fireChangeAttribute = nil,
    matchEndEventUntil = 0,
    matchSignalsBound = false,
    cachedKillerChar = nil,
    cachedKillerExpire = 0,
    killerWeaponScanCache = setmetatable({}, { __mode = "k" }),
    remoteCache = {},
    remoteScanCooldown = {},
    skillcheckCachedGui = nil,
    skillcheckCachedCheck = nil,
    skillcheckLastScanTick = 0,
    isActualKillerFast = nil,
    isLocalLobbyOrEnded = nil,
    isMatchLoadingOrIntro = nil,
    bindMatchEndSignals = nil,
    roleCacheVal = nil,
    roleCacheExp = 0,
    genEspFallbackTick = 0,
    hookEspFallbackTick = 0,
    _loadingCacheVal = false,
    _loadingCacheExp = 0,
    _endedCacheVal = false,
    _endedCacheExp = 0,
    survivorEXApplyToken = 0
}

do
ViolenceTab = Window:Tab({
    Title = "Violence District",
    Icon = "swords"
})

V_ESPSection = ViolenceTab:Section({
    Title = "ESP & Visuals"
})

V_SurvivorEXSection = ViolenceTab:Section({
    Title = "Survivor EX"
})

V_TestLabSection = ViolenceTab:Section({
    Title = "Underground Test Lab"
})

V_ObjectiveSection = ViolenceTab:Section({
    Title = "Objectives & Skillcheck"
})

V_CombatSection = ViolenceTab:Section({
    Title = "Combat & Defense"
})

V_RescueSection = ViolenceTab:Section({
    Title = "Rescue & Team"
})

V_RoleSection = ViolenceTab:Section({
    Title = "Role Detection & Mode Switcher"
})

-- ============================================================
-- AUTHORITATIVE ROLE IDENTIFICATION (KILLER & SURVIVOR)
-- ============================================================
-- Authoritative role identification variables initialized at top level

local function isScreenGuiActive(gui)
    if not gui then return false end
    if gui:IsA("ScreenGui") then
        return gui.Enabled == true
    end
    if gui:IsA("GuiObject") then
        return gui.Visible == true
    end
    return true
end

vdESPState.isActualKiller = function()
    local myChar = player.Character
    if not myChar then return false end

    -- 1. Explicit Team verification (Authoritative in Violence District)
    if player.Team then
        local tName = player.Team.Name:lower()
        if tName:find("killer") or tName:find("slasher") then
            return true
        end
        if tName:find("survivor") or tName:find("lobby") or tName:find("spectat") then
            return false
        end
    end

    -- 2. Authoritative CollectionService Role Tags
    if CollectionService then
        if CollectionService:HasTag(myChar, "Killer") or CollectionService:HasTag(myChar, "Killers")
            or CollectionService:HasTag(player, "Killer") or CollectionService:HasTag(player, "Killers") then
            return true
        end
        if CollectionService:HasTag(myChar, "Survivor") or CollectionService:HasTag(myChar, "Survivors")
            or CollectionService:HasTag(player, "Survivor") or CollectionService:HasTag(player, "Survivors") then
            return false
        end
    end

    -- 3. Authoritative explicit Role / boolean IsKiller attributes (NEVER check SelectedKiller or `~= nil`, since Survivors also store SelectedKiller and false attrs!)
    if player:GetAttribute("IsKiller") == true or myChar:GetAttribute("IsKiller") == true
        or player:GetAttribute("Killer") == true or myChar:GetAttribute("Killer") == true
        or player:GetAttribute("killer") == true or myChar:GetAttribute("killer") == true then
        return true
    end
    local pRole = player:GetAttribute("Role") or myChar:GetAttribute("Role")
    if type(pRole) == "string" then
        local rLower = pRole:lower()
        if rLower == "killer" or rLower == "slasher" then
            return true
        end
        if rLower:find("survivor") or rLower == "lobby" or rLower:find("spectat") then
            return false
        end
    end

    -- 4. Survivor-exclusive gameplay attributes & hooked/knocked states
    if (isCharacterHooked and isCharacterHooked(myChar))
        or (isCharacterKnocked and isCharacterKnocked(myChar))
        or myChar:GetAttribute("HookCount") ~= nil
        or myChar:GetAttribute("isRepairing") == true
        or myChar:GetAttribute("isHealing") == true
        or myChar:GetAttribute("isDroppingPallet") == true
        or myChar:GetAttribute("isUnhooking") == true
        or myChar:GetAttribute("isExiting") == true
        or myChar:GetAttribute("isSliding") == true then
        return false
    end

    -- 5. Active visible PlayerGui HUD (require Enabled == true on ScreenGui; never match disabled/preloaded templates!)
    local pg = player:FindFirstChild("PlayerGui")
    if pg then
        local killerHudActive = false
        local survivorHudActive = false
        for _, gui in ipairs(pg:GetChildren()) do
            local gName = gui.Name:lower()
            if gName ~= "killerperks" then
                if (gName == "slasher" or gName:find("slasher-") or gName == "killergui" or gName == "killerhud") and isScreenGuiActive(gui) then
                    killerHudActive = true
                elseif (gName == "survivor" or gName:find("survivor-")) and isScreenGuiActive(gui) then
                    survivorHudActive = true
                end
            end
        end
        if killerHudActive and not survivorHudActive then
            return true
        end
        if survivorHudActive and not killerHudActive then
            return false
        end
    end

    -- 6. Strict boolean Killer gameplay attributes & exclusive Killer components
    local kCarry = myChar:GetAttribute("killercarry")
    if myChar:GetAttribute("Butcher") == true
        or myChar:GetAttribute("ChainBusy") == true
        or myChar:GetAttribute("Frenzy") == true
        or myChar:GetAttribute("Pursuit") == true
        or myChar:GetAttribute("Stalker") == true
        or myChar:GetAttribute("Hidden") == true
        or myChar:GetAttribute("isAttacking") == true
        or myChar:GetAttribute("isLunging") == true
        or kCarry == true or (type(kCarry) == "string" and #kCarry > 0) then
        return true
    end
    if myChar:FindFirstChild("CancelVault") or myChar:FindFirstChild("RedStain")
        or myChar:FindFirstChild("KillerHitbox") or myChar:FindFirstChild("KillerCollider") then
        return true
    end

    -- 7. Equipped or Backpack Killer Tool weapons (exclude Survivor tools)
    local function isKillerToolItem(item)
        if not item:IsA("Tool") then return false end
        local iName = item.Name:lower()
        if iName:find("parry") or iName:find("dagger") or iName:find("shield") or iName:find("medkit")
            or iName:find("bandage") or iName:find("toolbox") or iName:find("flashlight") then
            return false
        end
        return iName:find("cleaver") or iName:find("machete") or iName:find("chainsaw")
            or iName:find("killerweapon") or iName:find("beartrap") or iName:find("slasher")
            or iName:find("axe") or iName:find("blade")
    end

    for _, item in ipairs(myChar:GetChildren()) do
        if isKillerToolItem(item) then
            return true
        end
    end
    local bp = player:FindFirstChild("Backpack")
    if bp then
        for _, item in ipairs(bp:GetChildren()) do
            if isKillerToolItem(item) then
                return true
            end
        end
    end

    return false
end

local function checkPlayerKillerStatus()
    -- If user has enabled any killer automation feature, treat as Killer for combat/aim
    if autoCatchEnabled or autoCatchEXEnabled or autoAimSurvivorEnabled or autoHitSurvivorEnabled or autoHookSurvivorEnabled then
        return true
    end
    return vdESPState.isActualKiller()
end

vdESPState.isAnyKillerFeatureActive = function()
    return autoCatchEnabled or autoCatchEXEnabled or autoAimSurvivorEnabled or autoHitSurvivorEnabled or autoHookSurvivorEnabled
end

isPlayerKiller = checkPlayerKillerStatus

autoRoleAdaptEnabled = false -- Default to false so it NEVER disables active user toggles
local lastDetectedRole = nil

vdESPState.isActualKillerFast = function()
    local myChar = player.Character
    if not myChar then return false end
    if player.Team then
        local tName = player.Team.Name:lower()
        if tName:find("killer") or tName:find("slasher") then return true end
        if tName:find("survivor") or tName:find("lobby") or tName:find("spectat") then return false end
    end
    if CollectionService then
        if CollectionService:HasTag(myChar, "Killer") or CollectionService:HasTag(myChar, "Killers")
            or CollectionService:HasTag(player, "Killer") or CollectionService:HasTag(player, "Killers") then
            return true
        end
        if CollectionService:HasTag(myChar, "Survivor") or CollectionService:HasTag(myChar, "Survivors")
            or CollectionService:HasTag(player, "Survivor") or CollectionService:HasTag(player, "Survivors") then
            return false
        end
    end
    if player:GetAttribute("IsKiller") == true or myChar:GetAttribute("IsKiller") == true
        or player:GetAttribute("Killer") == true or myChar:GetAttribute("Killer") == true
        or player:GetAttribute("killer") == true or myChar:GetAttribute("killer") == true then
        return true
    end
    return false
end

local function isTruthyGameAttr(obj, attrName)
    if not obj then return false end
    local val = obj:GetAttribute(attrName)
    return val ~= nil and val ~= false and val ~= 0 and val ~= ""
end

local function isLocalInActiveRoundUIOrTag(myChar)
    if myChar and CollectionService and CollectionService:HasTag(myChar, "PlayingRound") then
        return true
    end
    local pg = player:FindFirstChild("PlayerGui")
    if pg then
        for _, gName in ipairs({ "Survivor", "Survivor-mob", "Survivor-con", "Slasher", "Slasher-mob", "Slasher-con", "KillerGui", "KillerHUD" }) do
            local g = pg:FindFirstChild(gName)
            if g and isScreenGuiActive(g) then
                return true
            end
        end
    end
    if myChar then
        if myChar:GetAttribute("isRepairing") == true or myChar:GetAttribute("isHealing") == true
            or myChar:GetAttribute("isDroppingPallet") == true or myChar:GetAttribute("isUnhooking") == true
            or myChar:GetAttribute("isExiting") == true or myChar:GetAttribute("isSliding") == true
            or myChar:GetAttribute("Butcher") == true or myChar:GetAttribute("isAttacking") == true
            or myChar:GetAttribute("isLunging") == true then
            return true
        end
    end
    return false
end

vdESPState.hasGlobalMatchEnded = function()
    local nowEndedClock = tick()
    if vdESPState and vdESPState._endedCacheExp and nowEndedClock < vdESPState._endedCacheExp then
        return vdESPState._endedCacheVal == true
    end
    local function finishEnded(val)
        if vdESPState then
            vdESPState._endedCacheVal = val
            vdESPState._endedCacheExp = nowEndedClock + 0.20
        end
        return val
    end

    if player:GetAttribute("isspectating") == true
        or player:GetAttribute("killerend") == true
        or player:GetAttribute("spectate") == true
        or isTruthyGameAttr(player, "spectatingplayer") then
        return finishEnded(true)
    end

    local myChar = player.Character
    local teamLow = player.Team and player.Team.Name:lower() or ""
    local onMatchTeam = (teamLow == "killer" or teamLow:find("killer") or teamLow:find("slasher") or teamLow == "survivors" or teamLow:find("survivor"))
    local deadOrEscapedSelf = (player:GetAttribute("IsDead") == true or player:GetAttribute("HasEscaped") == true or isTruthyGameAttr(player, "RankedFinishOrder"))
        or (myChar and (myChar:GetAttribute("IsDead") == true or myChar:GetAttribute("HasEscaped") == true or isTruthyGameAttr(myChar, "RankedFinishOrder")))
    if deadOrEscapedSelf then
        return finishEnded(true)
    end

    local activelyPlayingMatch = (onMatchTeam or isLocalInActiveRoundUIOrTag(myChar)) and not deadOrEscapedSelf

    if vdESPState and (vdESPState.matchEndEventUntil or 0) > tick() then
        if ReplicatedStorage
            and ReplicatedStorage:GetAttribute("RoundInProgress") == true
            and activelyPlayingMatch then
            vdESPState.matchEndEventUntil = 0
        else
            return finishEnded(true)
        end
    end

    if ReplicatedStorage then
        if ReplicatedStorage:GetAttribute("RoundInProgress") == false and not activelyPlayingMatch then
            return finishEnded(true)
        end
        if ReplicatedStorage:GetAttribute("RankedMode") == true then
            local rState = ReplicatedStorage:GetAttribute("RankedState")
            if rState == "Cancelled" or rState == "Completed" then
                return finishEnded(true)
            end
        end
    end

    for _, root in ipairs({ workspace, ReplicatedStorage }) do
        if root then
            for _, attr in ipairs({ "GameOver", "MatchOver", "MatchEnded", "RoundEnded", "GameEnded", "RoundOver" }) do
                if root:GetAttribute(attr) == true then
                    return finishEnded(true)
                end
            end
            for _, stAttr in ipairs({ "State", "GameState", "RoundState", "MatchState" }) do
                local val = root:GetAttribute(stAttr)
                if type(val) == "string" then
                    local low = val:lower()
                    if low == "ended" or low == "gameover" or low == "results" or low == "postgame" or low == "intermission" then
                        return finishEnded(true)
                    end
                end
            end
        end
    end

    local pg = player:FindFirstChild("PlayerGui")
    if pg then
        for _, gui in ipairs(pg:GetChildren()) do
            if gui:IsA("ScreenGui") and gui.Enabled then
                local gLow = gui.Name:lower()
                if not gLow:find("windui") and not gLow:find("skillcheck") and not gLow:find("riel") then
                    if gLow == "results" then
                        -- NOTE: Camera resetter enables Results.Enabled on PC during matches while christmasrewardframe stays Visible=true offscreen!
                        -- Only treat Results as open when its actual match-end Frame or FrameRanked panel is Visible.
                        local resFrame = gui:FindFirstChild("Frame") or gui:FindFirstChild("FrameRanked")
                        if resFrame and resFrame:IsA("GuiObject") and resFrame.Visible and resFrame.AbsoluteSize.X > 30 and resFrame.AbsoluteSize.Y > 30 then
                            return finishEnded(true)
                        end
                    elseif gLow == "endscreen"
                        or gLow:find("matchresult") or gLow:find("endscreen") or gLow:find("postgame") or gLow:find("gameover")
                        or gLow:find("roundover") or gLow:find("roundend") or gLow:find("matchend") then
                        -- Camera resetter also enables all non-suffixed ScreenGuis at round start on PC; ignore if actively playing round unless frame genuinely shown
                        if not activelyPlayingMatch then
                            for _, child in ipairs(gui:GetChildren()) do
                                if child:IsA("GuiObject") and child.Visible and child.AbsoluteSize.X > 30 and child.AbsoluteSize.Y > 30 then
                                    return finishEnded(true)
                                end
                            end
                        end
                    end
                end
            end
        end
    end
    return finishEnded(false)
end

vdESPState.isLocalLobbyOrEnded = function()
    local myChar = player.Character
    if not myChar or not myChar.Parent then return true end
    if vdESPState.hasGlobalMatchEnded() then
        return true
    end
    if isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, player) then
        return true
    end
    return false
end

-- Returns true while the client is streaming/loading the map or playing the intro cutscene
-- (before Camera resetter / RoundScriptsActive == true unlocks gameplay controls).
vdESPState.isMatchLoadingOrIntro = function()
    local nowClock = tick()
    if vdESPState and vdESPState._loadingCacheExp and nowClock < vdESPState._loadingCacheExp then
        return vdESPState._loadingCacheVal == true
    end
    local function finishLoading(val)
        if vdESPState then
            vdESPState._loadingCacheVal = val
            vdESPState._loadingCacheExp = nowClock + 0.15
        end
        return val
    end

    local myChar = player.Character
    if not myChar or not myChar.Parent or not myChar:FindFirstChild("HumanoidRootPart") then
        return finishLoading(true)
    end

    if ReplicatedStorage then
        if ReplicatedStorage:GetAttribute("RankedCoverVisible") == true then
            return finishLoading(true)
        end
        if ReplicatedStorage:GetAttribute("RankedMode") == true or ReplicatedStorage:GetAttribute("RankedArrivalPending") == true then
            local rState = ReplicatedStorage:GetAttribute("RankedState")
            if rState == "Loading" or rState == "Intro" then
                return finishLoading(true)
            end
        end
    end

    local roundScriptsActive = myChar:GetAttribute("RoundScriptsActive")
    if roundScriptsActive == true or myChar:GetAttribute("RankedIntroComplete") == true then
        return finishLoading(false)
    end
    if roundScriptsActive == false then
        return finishLoading(true)
    end

    -- Check StarterGui.Darkness.Frame loading screen (only when cover Frame is actually opaque, since Loading children keep Visible=true after fade)
    local pg = player:FindFirstChild("PlayerGui")
    if pg then
        local darknessGui = pg:FindFirstChild("Darkness")
        if darknessGui and darknessGui:IsA("ScreenGui") and darknessGui.Enabled then
            local df = darknessGui:FindFirstChild("Frame")
            if df and df:IsA("GuiObject") and df.Visible and (df.BackgroundTransparency or 1) < 0.5 then
                return finishLoading(true)
            end
        end
    end

    local isInteracting = myChar:GetAttribute("isRepairing") == true
        or myChar:GetAttribute("isHealing") == true
        or myChar:GetAttribute("isAttacking") == true
        or myChar:GetAttribute("isLunging") == true
    if isInteracting then
        return finishLoading(false)
    end

    if ReplicatedStorage and ReplicatedStorage:GetAttribute("RoundInProgress") == true then
        local hasMap = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        local hasGens = CollectionService and #CollectionService:GetTagged("GeneratorPoint") > 0
        local cam = workspace.CurrentCamera
        if not hasMap or not hasGens then
            return finishLoading(true)
        end
        if cam and cam.CameraType == Enum.CameraType.Scriptable then
            return finishLoading(true)
        end
        local elapsedInRound = (vdESPState.matchStartTime or 0) > 0 and (nowClock - vdESPState.matchStartTime) or 0
        if elapsedInRound < 1.0 and not isLocalInActiveRoundUIOrTag(myChar) then
            return finishLoading(true)
        end
    end

    return finishLoading(false)
end

vdESPState.countLivingMatchSurvivors = function()
    local living = 0
    local counted = {}
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player then
            local c = plr.Character
            if c and c.Parent and c:IsDescendantOf(workspace) and not counted[c] then
                counted[c] = true
                local hum = c:FindFirstChildOfClass("Humanoid")
                local cHrp = c:FindFirstChild("HumanoidRootPart")
                local inArena = (not myHrp) or (not cHrp) or ((myHrp.Position - cHrp.Position).Magnitude < 700)
                if hum and hum.Health > 0
                    and inArena
                    and c:GetAttribute("IsDead") ~= true
                    and c:GetAttribute("Sacrificed") ~= true
                    and c:GetAttribute("HasEscaped") ~= true
                    and c:GetAttribute("Escaped") ~= true
                    and (not CollectionService or not CollectionService:HasTag(c, "Killer"))
                    and (not isEntityInLobbyOrSpectating or not isEntityInLobbyOrSpectating(c, plr)) then
                    living = living + 1
                end
            end
        end
    end
    if CollectionService then
        for _, tagName in ipairs({ "SurvivorBot", "Survivor" }) do
            pcall(function()
                for _, c in ipairs(CollectionService:GetTagged(tagName)) do
                    if c:IsA("Model") and c ~= player.Character and c:IsDescendantOf(workspace) and not counted[c] then
                        counted[c] = true
                        local hum = c:FindFirstChildOfClass("Humanoid")
                        local cHrp = c:FindFirstChild("HumanoidRootPart")
                        local ownerPlr = Players:GetPlayerFromCharacter(c)
                        local inArena = (not myHrp) or (not cHrp) or ((myHrp.Position - cHrp.Position).Magnitude < 700)
                        if ownerPlr ~= player and hum and hum.Health > 0
                            and inArena
                            and c:GetAttribute("IsDead") ~= true
                            and c:GetAttribute("Sacrificed") ~= true
                            and c:GetAttribute("HasEscaped") ~= true
                            and c:GetAttribute("Escaped") ~= true
                            and (not isEntityInLobbyOrSpectating or not isEntityInLobbyOrSpectating(c, ownerPlr)) then
                            living = living + 1
                        end
                    end
                end
            end)
        end
    end
    return living
end

vdESPState.detectRole = function()
    local nowClock = tick()
    if vdESPState and vdESPState.roleCacheVal and nowClock < (vdESPState.roleCacheExp or 0) then
        return vdESPState.roleCacheVal
    end
    local function finishRole(r)
        if vdESPState then
            vdESPState.roleCacheVal = r
            vdESPState.roleCacheExp = nowClock + 0.20
        end
        return r
    end

    local myChar = player.Character
    if not myChar or not myChar.Parent or not myChar:FindFirstChild("HumanoidRootPart") then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Lobby")
    end
    local myHum = myChar:FindFirstChildOfClass("Humanoid")
    if myHum and myHum.Health <= 0 then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Lobby")
    end
    if isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, player) then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Lobby")
    end
    local isPlayingTag = CollectionService and CollectionService:HasTag(myChar, "PlayingRound")
    if player.Team then
        local tName = player.Team.Name:lower()
        if (tName:find("lobby") or tName:find("spectat")) and not isPlayingTag and not isLocalInActiveRoundUIOrTag(myChar) then
            vdESPState.firstMapSeenTick = 0
            return finishRole("Lobby")
        end
    end
    local pRole = player:GetAttribute("Role") or myChar:GetAttribute("Role")
    if type(pRole) == "string" then
        local rLower = pRole:lower()
        if rLower == "lobby" or rLower:find("spectat") then
            vdESPState.firstMapSeenTick = 0
            return finishRole("Lobby")
        end
    end
    if vdESPState.hasGlobalMatchEnded() then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Lobby")
    end

    -- Use pure game-state Killer check FIRST (independent of Map folder naming!)
    if vdESPState.isActualKiller() then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Killer")
    end

    -- Confirm player is actively in match as Survivor (not standing in pre-match Lobby or pending Killer spawn)
    if player.Team and player.Team.Name:lower():find("survivor") then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Survivor")
    end
    if type(pRole) == "string" and pRole:lower():find("survivor") then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Survivor")
    end
    if CollectionService and (CollectionService:HasTag(myChar, "Survivor") or CollectionService:HasTag(player, "Survivor") or isPlayingTag) then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Survivor")
    end
    local pg = player:FindFirstChild("PlayerGui")
    if pg and (isScreenGuiActive(pg:FindFirstChild("Survivor-mob")) or isScreenGuiActive(pg:FindFirstChild("Survivor")) or isScreenGuiActive(pg:FindFirstChild("Survivor-con"))) then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Survivor")
    end
    if myChar:GetAttribute("isRepairing") ~= nil or myChar:GetAttribute("isHealing") ~= nil or myChar:GetAttribute("HookCount") ~= nil then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Survivor")
    end

    -- If another player/NPC is already confirmed Killer (without recursing into isPlayerKiller), we are Survivor
    local otherKillerFound = false
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and plr.Character ~= myChar and isCharacterKiller and isCharacterKiller(plr.Character, plr) then
            otherKillerFound = true
            break
        end
    end
    if not otherKillerFound and CollectionService then
        pcall(function()
            for _, obj in ipairs(CollectionService:GetTagged("Killer")) do
                if obj and obj:IsA("Model") and obj ~= myChar and obj:IsDescendantOf(workspace) then
                    otherKillerFound = true
                    break
                end
            end
        end)
    end
    if otherKillerFound then
        vdESPState.firstMapSeenTick = 0
        return finishRole("Survivor")
    end

    local hasMap = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
    local hasGens = CollectionService and #CollectionService:GetTagged("GeneratorPoint") > 0
    if hasMap or hasGens then
        if (vdESPState.firstMapSeenTick or 0) == 0 then
            vdESPState.firstMapSeenTick = nowClock
        elseif (nowClock - vdESPState.firstMapSeenTick) >= 1.6 then
            return finishRole("Survivor")
        end
    else
        vdESPState.firstMapSeenTick = 0
    end

    return finishRole("Lobby")
end

-- WindUI Toggle element API (ground truth from windui.lua, AFTER the v1.48 library fix):
--   element.Value  -> current boolean state (plain field; windui.lua:7024, written at 7103)
--   element:Set(value, isCallback, isAnim) -> windui.lua:7099-7113
--        ai.Set(an,ao,ap,aq) forwards `am:Set(an,an,ao ~= false,ap)` to the switch widget:
--        the widget reads its STATE from the 2nd forwarded slot (`aw`), fires the user
--        Callback - with that same state - unless the forwarded fire-flag is exactly `false`
--        (`ax = ax ~= false`, windui.lua:6770, callback payload at 6774) and skips the
--        tween when the forwarded skip-anim slot (`ay`) is truthy (windui.lua:6685).
--        (v1.47 fixed the STATE slot but bound the fire-flag to the 3rd argument, which
--         silently broke EVERY USER CLICK: the widget's own click handler calls
--         `ai:Set(not ai.Value, nil, ah.Window.NewElements)` -> the fire-flag became false
--         -> the user Callback never ran -> the switch flipped visually while the feature
--         flag stayed stale. v1.48 forwards state/isCallback/isAnim correctly.)
--   Section:Toggle() RETURNS the element object (windui.lua:11690), so it MUST be captured
--   to be driven at all.
--   GOTCHAS:
--     * element:Set must be called with COLON syntax. `element.Set(true)` passes `true` as
--       `self`, so the state argument becomes nil -> the switch would be forced OFF.
--     * A LOCKED element ignores Set() entirely (windui.lua:7100).
--     * The Callback does NOT run at creation time (the initial Set() passes isCallback=false,
--       windui.lua:7115), so every feature flag must be seeded explicitly.
--     * element.Value = true on its own is NOT enough: it does not update the switch visuals
--       and does not run the Callback (the feature flags would stay stale).
--   => `element.Value` is ALSO not a reliable "already applied" marker: it is only seeded from
--      `Default` and is never updated by a click that the widget rejected. The early-out
--      below therefore compares against OUR OWN cache of the last state we pushed, so the
--      first apply always syncs the widget AND fires the Callback exactly once.
vdESPState.setToggleSafe = function(toggleObj, desired)
    if not toggleObj then return false end
    if type(toggleObj.Set) ~= "function" then return false end
    if toggleObj.Locked then return false end
    local want = (desired == true)
    local applied = vdESPState._toggleAppliedState
    if not applied then
        applied = {}
        vdESPState._toggleAppliedState = applied
    end
    local key = tostring(toggleObj)
    -- Already pushed by us AND the element still reports the wanted state: skip, so we never
    -- re-fire a Callback that (re)starts a worker thread.
    if applied[key] ~= nil and applied[key] == want and toggleObj.Value == want then
        return true
    end
    applied[key] = want
    -- WindUI (fixed vendored build, windui.lua:7099): element:Set(value, isCallback, isAnim)
    --   -> the switch widget now receives the VALUE as its state and fires the user Callback
    --      exactly once with that state (windui.lua:6684, 6770-6774). The 2nd argument is the
    --      "fire the Callback" flag, so it must stay `true` for BOTH directions: the Callback
    --      is what keeps the feature flags (and therefore the behaviour) in sync.
    local ok = pcall(function()
        toggleObj:Set(want, true, true)
    end)
    -- Guarantee the logical state even if the widget refused the update.
    if toggleObj.Value ~= want then
        pcall(function() toggleObj.Value = want end)
    end
    return ok
end

vdESPState.applyRoleESPs = function(role)
    if not (vdESPState.killerToggle and vdESPState.genToggle and vdESPState.survivorToggle and vdESPState.hookToggle) then
        return false
    end
    if role == "Survivor" then
        vdESPState.setToggleSafe(vdESPState.survivorToggle, true)
        vdESPState.setToggleSafe(vdESPState.genToggle, true)
        vdESPState.setToggleSafe(vdESPState.killerToggle, true)
        vdESPState.setToggleSafe(vdESPState.hookToggle, false)
        return true
    elseif role == "Killer" then
        vdESPState.setToggleSafe(vdESPState.hookToggle, true)
        vdESPState.setToggleSafe(vdESPState.survivorToggle, true)
        vdESPState.setToggleSafe(vdESPState.genToggle, false)
        vdESPState.setToggleSafe(vdESPState.killerToggle, false)
        return true
    end
    return false
end

vdESPState.applyRoleSurvivorEX = function(role)
    if role == "Survivor" then
        if not (vdESPState.fleeKnockEXToggle and vdESPState.autoFleeToggle and vdESPState.rescueEXToggle and vdESPState.autoLeverEXToggle and vdESPState.ghostRepairEXToggle) then
            return false
        end
        -- The "Auto Return to Surface" behaviour is switched on EXPLICITLY (not only through
        -- the widget), so the Survivor automation can never stay buried without a way back.
        -- NOTE (v1.49): the Survivor role auto-apply FORCES the behaviour ON - the Survivor
        -- feature buries the character underground, so there MUST always be a way back up.
        -- A manual click AFTER this point is still honoured until the next role change.
        if vdESPState.applyAutoReturnSurface then
            vdESPState.applyAutoReturnSurface(true, true)
        end
        vdESPState.survivorEXApplyToken = (vdESPState.survivorEXApplyToken or 0) + 1
        local applyToken = vdESPState.survivorEXApplyToken
        task.spawn(function()
            local orderedToggles = {
                vdESPState.fleeKnockEXToggle,
                vdESPState.autoFleeToggle,
                vdESPState.rescueEXToggle,
                vdESPState.autoLeverEXToggle,
                vdESPState.autoExitEXToggle,
                vdESPState.ghostRepairEXToggle
                -- NOTE (v1.48): "Auto Return to Surface" is NOT in this list.
                -- It is driven by applyAutoReturnSurface() only, because a blind
                -- Set(true) here would override an explicit user choice (switch OFF).
            }
            for _, tgl in ipairs(orderedToggles) do
                if not scriptRunning
                    or vdESPState.survivorEXApplyToken ~= applyToken
                    or not vdESPState.autoSurvivorEXEnabled
                    or (vdESPState.hasGlobalMatchEnded and vdESPState.hasGlobalMatchEnded())
                    or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()) then
                    if vdESPState.lastAppliedEXRole == "Survivor" then
                        vdESPState.lastAppliedEXRole = nil
                    end
                    return
                end
                local curRole = vdESPState.detectRole and vdESPState.detectRole()
                if curRole ~= "Survivor" then
                    if vdESPState.lastAppliedEXRole == "Survivor" then
                        vdESPState.lastAppliedEXRole = nil
                    end
                    return
                end
                if tgl then
                    -- `ghostAutoReturn` is forward-declared at the top of this file, so the
                    -- behaviour flag and the widget are kept in sync by the same Set() call.
                    vdESPState.setToggleSafe(tgl, true)
                end
                task.wait(0.04)
            end
        end)
        return true
    else
        vdESPState.survivorEXApplyToken = (vdESPState.survivorEXApplyToken or 0) + 1
        vdESPState.setToggleSafe(vdESPState.ghostRepairEXToggle, false)
        vdESPState.setToggleSafe(vdESPState.autoLeverEXToggle, false)
        vdESPState.setToggleSafe(vdESPState.autoExitEXToggle, false)
        vdESPState.setToggleSafe(vdESPState.rescueEXToggle, false)
        vdESPState.setToggleSafe(vdESPState.autoFleeToggle, false)
        vdESPState.setToggleSafe(vdESPState.fleeKnockEXToggle, false)
        -- The runtime flag is switched off explicitly as well (the widget alone is not enough:
        -- the "Auto Return to Surface" behaviour flag lives outside the toggle element).
        if vdESPState.applyAutoReturnSurface then
            vdESPState.applyAutoReturnSurface(false)
        end
        return true
    end
end

vdESPState.applyRoleKillerEX = function(role)
    if not vdESPState.autoCatchEXToggle then
        return false
    end
    if role == "Killer" then
        vdESPState.setToggleSafe(vdESPState.autoCatchEXToggle, true)
        return true
    else
        vdESPState.setToggleSafe(vdESPState.autoCatchEXToggle, false)
        vdESPState.setToggleSafe(vdESPState.autoCatchToggle, false)
        autoCatchEXEnabled = false
        autoCatchEnabled = false
        return true
    end
end

vdESPState.shutdownAllEXOnMatchEnd = function(notifyMsg)
    vdESPState.applyRoleSurvivorEX("Lobby")
    vdESPState.applyRoleKillerEX("Lobby")

    -- Hard-stop fallback states in case any session started before toggles linked
    ghostRepairEXEnabled = false
    ghostRepairEXSession = (ghostRepairEXSession or 0) + 1
    if stopGhostRepairEX then pcall(stopGhostRepairEX) end
    vdESPState.autoFleeEnabled = false
    vdESPState.autoFleeBlocking = false
    vdESPState.autoFleeHoldPos = nil
    vdESPState.autoFleeSession = (vdESPState.autoFleeSession or 0) + 1
    vdESPState.fleeKnockEXEnabled = false
    vdESPState.fleeKnockEXBlocking = false
    vdESPState.fleeKnockHoldPos = nil
    vdESPState.fleeKnockEXSession = (vdESPState.fleeKnockEXSession or 0) + 1
    vdESPState.rescueEXEnabled = false
    vdESPState.rescueEXHoldPos = nil
    vdESPState.rescueEXWantsPriority = false
    vdESPState.rescueEXSession = (vdESPState.rescueEXSession or 0) + 1
    vdESPState.autoLeverEXEnabled = false
    vdESPState.autoExitEXEnabled = false
    vdESPState.autoLeverEXHoldPos = nil
    vdESPState.autoLeverEXWantsPriority = false
    vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1

    autoCatchEXEnabled = false
    autoCatchEnabled = false
    catchSession = (catchSession or 0) + 1
    currentKillerTarget = nil
    local unlockFn = vdESPState and vdESPState.unlockCameraAndMovement
    if unlockFn then
        pcall(unlockFn)
    end
    if notifyMsg then
        pcall(function()
            WindUI:Notify({ Title = "🏁 Match Finished", Content = notifyMsg, Duration = 3 })
        end)
    end
end

-- The three master role toggles are captured on vdESPState so their state can be read back
-- (element.Value) and so they can be forced ON at creation: WindUI creates a `Default = true`
-- switch in the OFF state and never runs its Callback (windui.lua:7107), so without this the
-- widget would stay visually OFF while the feature flags were already enabled.
do
    local roleToggleRef = nil
    roleToggleRef = V_RoleSection:Toggle({
        Title = "Auto Role ESP",
        Description = "Auto-detects Killer/Survivor role: enables Survivor, Generator & Killer ESP for Survivor; Hook & Survivor ESP for Killer",
        Default = true,
        -- The state is read from the element itself (element.Value): WindUI forwards the switch
        -- state in a different slot than the one the Callback receives (windui.lua:7099-7107),
        -- so the callback argument can be nil/stale while element.Value is always up to date.
        Callback = function(v)
            local state = (roleToggleRef and roleToggleRef.Value)
            if state == nil then
                state = (v == true)
            end
            vdESPState.autoRoleESPEnabled = (state == true)
            if vdESPState.autoRoleESPEnabled then
                vdESPState.lastAppliedRole = nil
            end
        end
    })
    vdESPState.autoRoleESPToggle = roleToggleRef
    vdESPState.autoRoleESPEnabled = true
    if vdESPState.setToggleSafe then
        vdESPState.setToggleSafe(roleToggleRef, true)
    end
    vdESPState.autoRoleESPEnabled = true
end

do
    local survExToggleRef = nil
    survExToggleRef = V_RoleSection:Toggle({
        Title = "Auto Survivor EX",
        Description = "Automatically activates all Survivor EX features when Survivor and turns them OFF when match ends or Killer",
        Default = true,
        -- State read from the element itself (see "Auto Role ESP" for the WindUI slot detail)
        Callback = function(v)
            local state = (survExToggleRef and survExToggleRef.Value)
            if state == nil then
                state = (v == true)
            end
            vdESPState.autoSurvivorEXEnabled = (state == true)
            if vdESPState.autoSurvivorEXEnabled then
                vdESPState.lastAppliedEXRole = nil
            end
        end
    })
    vdESPState.autoSurvivorEXToggle = survExToggleRef
    vdESPState.autoSurvivorEXEnabled = true
    if vdESPState.setToggleSafe then
        vdESPState.setToggleSafe(survExToggleRef, true)
    end
    vdESPState.autoSurvivorEXEnabled = true
end

do
    local killerExToggleRef = nil
    killerExToggleRef = V_RoleSection:Toggle({
        Title = "Auto Killer Catch EX",
        Description = "Automatically enables Auto Catch EX when playing Killer and turns it OFF when match finishes",
        Default = true,
        -- State read from the element itself (see "Auto Role ESP" for the WindUI slot detail)
        Callback = function(v)
            local state = (killerExToggleRef and killerExToggleRef.Value)
            if state == nil then
                state = (v == true)
            end
            vdESPState.autoKillerEXEnabled = (state == true)
            if vdESPState.autoKillerEXEnabled then
                vdESPState.lastAppliedKillerRole = nil
            end
        end
    })
    vdESPState.autoKillerEXToggle = killerExToggleRef
    vdESPState.autoKillerEXEnabled = true
    if vdESPState.setToggleSafe then
        vdESPState.setToggleSafe(killerExToggleRef, true)
    end
    vdESPState.autoKillerEXEnabled = true
end

V_RoleSection:Toggle({
    Title = "Auto Role Adapt",
    Description = "Automatically detects Killer/Survivor role and auto-disables opposing features",
    Default = false,
    Callback = function(v)
        autoRoleAdaptEnabled = v
    end
})

-- Background Auto-Role, Match-Finish Shutdown & Auto-ESP Monitor Thread (runs every 0.5 seconds)
vdESPState.bindMatchEndSignals = function()
    if vdESPState.matchSignalsBound then return end
    vdESPState.matchSignalsBound = true

    local function triggerImmediateMatchEnd(reasonText)
        if vdESPState.matchActiveRole ~= nil and not vdESPState.matchFinishedHandled then
            local prevRole = vdESPState.matchActiveRole
            vdESPState.matchFinishedHandled = true
            vdESPState.matchActiveRole = nil
            vdESPState.lastAppliedRole = nil
            vdESPState.lastAppliedEXRole = nil
            vdESPState.lastAppliedKillerRole = nil
            vdESPState.killerSawLivingSurvivor = false
            vdESPState.killerNoSurvivorsSince = 0
            task.spawn(function()
                pcall(function()
                    vdESPState.shutdownAllEXOnMatchEnd(
                        (prevRole == "Killer") and (reasonText or "Match finished! Auto Catch EX turned OFF.") or (reasonText or "Match finished! All Survivor EX turned OFF.")
                    )
                end)
            end)
        end
    end

    pcall(function()
        ReplicatedStorage:GetAttributeChangedSignal("RoundInProgress"):Connect(function()
            vdESPState.roleCacheExp = 0
            vdESPState._loadingCacheExp = 0
            vdESPState._endedCacheExp = 0
            local inProg = ReplicatedStorage:GetAttribute("RoundInProgress")
            if inProg == true then
                vdESPState.matchEndEventUntil = 0
                vdESPState.matchFinishedHandled = false
                vdESPState.cachedKillerChar = nil
                vdESPState.cachedKillerExpire = 0
            elseif inProg == false then
                vdESPState.matchEndEventUntil = tick() + 10.0
                triggerImmediateMatchEnd("Round ended! Automation turned OFF.")
            end
        end)

        ReplicatedStorage:GetAttributeChangedSignal("RankedState"):Connect(function()
            vdESPState.roleCacheExp = 0
            vdESPState._loadingCacheExp = 0
            vdESPState._endedCacheExp = 0
            if ReplicatedStorage:GetAttribute("RankedMode") == true then
                local rState = ReplicatedStorage:GetAttribute("RankedState")
                if rState == "Cancelled" or rState == "Completed" then
                    vdESPState.matchEndEventUntil = tick() + 10.0
                    triggerImmediateMatchEnd("Ranked match ended! Automation turned OFF.")
                elseif rState == "Intro" or rState == "Live" then
                    vdESPState.matchEndEventUntil = 0
                end
            end
        end)

        ReplicatedStorage:GetAttributeChangedSignal("RankedCoverVisible"):Connect(function()
            vdESPState._loadingCacheExp = 0
        end)
    end)

    pcall(function()
        player:GetPropertyChangedSignal("Team"):Connect(function()
            vdESPState.roleCacheExp = 0
            vdESPState._loadingCacheExp = 0
            vdESPState._endedCacheExp = 0
            local t = player.Team
            if t then
                local low = t.Name:lower()
                if (low:find("spectat") or low:find("lobby")) and not isLocalInActiveRoundUIOrTag(player.Character) then
                    triggerImmediateMatchEnd("Returned to Lobby! Automation turned OFF.")
                elseif (low == "killer" or low:find("survivor"))
                    and player:GetAttribute("isspectating") ~= true
                    and player:GetAttribute("killerend") ~= true then
                    vdESPState.matchEndEventUntil = 0
                    vdESPState.cachedKillerChar = nil
                    vdESPState.cachedKillerExpire = 0
                end
            end
        end)

        for _, attr in ipairs({ "isspectating", "killerend", "spectate", "IsDead", "HasEscaped", "spectatingplayer", "RankedFinishOrder" }) do
            pcall(function()
                player:GetAttributeChangedSignal(attr):Connect(function()
                    vdESPState.roleCacheExp = 0
                    local isTripped = (attr == "spectatingplayer" or attr == "RankedFinishOrder")
                        and isTruthyGameAttr(player, attr)
                        or (player:GetAttribute(attr) == true)
                    if isTripped then
                        if attr == "isspectating" or attr == "killerend" then
                            vdESPState.matchEndEventUntil = tick() + 10.0
                        end
                        triggerImmediateMatchEnd("Entered Spectator/Endscreen! Automation turned OFF.")
                    end
                end)
            end)
        end
    end)

    pcall(function()
        local remotesFolder = ReplicatedStorage:FindFirstChild("Remotes")
        if remotesFolder then
            local gameRemotes = remotesFolder:FindFirstChild("Game")
            if gameRemotes then
                for _, rName in ipairs({ "PlayEndscreen", "showresults", "verifyscripts" }) do
                    local r = gameRemotes:FindFirstChild(rName)
                    if r and r:IsA("RemoteEvent") then
                        r.OnClientEvent:Connect(function()
                            vdESPState.roleCacheExp = 0
                            if rName == "verifyscripts" then
                                triggerImmediateMatchEnd("Returned to Lobby.")
                            else
                                vdESPState.matchEndEventUntil = tick() + 10.0
                                triggerImmediateMatchEnd("Match ended! Returning to Lobby.")
                            end
                        end)
                    end
                end
            end
            local roundRemote = remotesFolder:FindFirstChild("Round")
            if roundRemote and roundRemote:IsA("RemoteEvent") then
                roundRemote.OnClientEvent:Connect(function(inRound)
                    vdESPState.roleCacheExp = 0
                    if inRound == true then
                        vdESPState.matchEndEventUntil = 0
                        vdESPState.matchFinishedHandled = false
                    elseif inRound == false then
                        vdESPState.matchEndEventUntil = tick() + 8.0
                        triggerImmediateMatchEnd("Round finished! Returning to Lobby.")
                    end
                end)
            end
        end
    end)
end

task.defer(function()
    pcall(vdESPState.bindMatchEndSignals)
end)

task.spawn(function()
    while scriptRunning do
        pcall(function()
            if not scriptRunning then return end

            local matchRole = vdESPState.detectRole()
            if matchRole == "Lobby" then
                if vdESPState.matchActiveRole ~= nil and not vdESPState.matchFinishedHandled then
                    local prevRole = vdESPState.matchActiveRole
                    vdESPState.matchActiveRole = nil
                    vdESPState.matchFinishedHandled = false
                    vdESPState.lastAppliedRole = nil
                    vdESPState.lastAppliedEXRole = nil
                    vdESPState.lastAppliedKillerRole = nil
                    vdESPState.killerSawLivingSurvivor = false
                    vdESPState.killerNoSurvivorsSince = 0
                    vdESPState.shutdownAllEXOnMatchEnd(
                        (prevRole == "Killer") and "Match finished! Auto Catch EX turned OFF." or "Match finished! All Survivor EX turned OFF."
                    )
                else
                    vdESPState.matchFinishedHandled = false
                    vdESPState.lastAppliedRole = nil
                    vdESPState.lastAppliedEXRole = nil
                    vdESPState.lastAppliedKillerRole = nil
                    vdESPState.killerSawLivingSurvivor = false
                    vdESPState.killerNoSurvivorsSince = 0
                    -- Always force Auto Catch EX / Auto Catch OFF while in Lobby
                    if autoCatchEXEnabled
                        or autoCatchEnabled
                        or (vdESPState.autoCatchEXToggle and vdESPState.autoCatchEXToggle.Value == true)
                        or (vdESPState.autoCatchToggle and vdESPState.autoCatchToggle.Value == true) then
                        vdESPState.applyRoleKillerEX("Lobby")
                    end
                    -- Only force Survivor EX OFF while idle in Lobby if match-end / spectate UI is confirmed active
                    if vdESPState.hasGlobalMatchEnded() then
                        local anySurvivorActiveInEnded = vdESPState.autoExitEXEnabled
                            or vdESPState.autoLeverEXEnabled
                            or ghostRepairEXEnabled
                            or vdESPState.autoFleeEnabled
                            or vdESPState.fleeKnockEXEnabled
                            or vdESPState.rescueEXEnabled
                        if anySurvivorActiveInEnded then
                            vdESPState.shutdownAllEXOnMatchEnd(nil)
                        end
                    end
                end
            else
                if not vdESPState.matchFinishedHandled then
                    if vdESPState.matchActiveRole ~= matchRole then
                        vdESPState.matchActiveRole = matchRole
                        vdESPState.matchStartTime = tick()
                        vdESPState.killerSawLivingSurvivor = false
                        vdESPState.killerNoSurvivorsSince = 0
                        vdESPState._loadingCacheExp = 0
                    end

                    local loadingOrIntro = vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()
                    if not loadingOrIntro then
                        if vdESPState.autoRoleESPEnabled and matchRole ~= vdESPState.lastAppliedRole then
                            if vdESPState.applyRoleESPs(matchRole) then
                                vdESPState.lastAppliedRole = matchRole
                            end
                        end

                        if matchRole == "Survivor" then
                            if vdESPState.autoSurvivorEXEnabled and vdESPState.lastAppliedEXRole ~= "Survivor" then
                                if vdESPState.applyRoleSurvivorEX("Survivor") then
                                    vdESPState.lastAppliedEXRole = "Survivor"
                                end
                            end
                            if vdESPState.lastAppliedKillerRole ~= "Survivor" then
                                if vdESPState.applyRoleKillerEX("Survivor") then
                                    vdESPState.lastAppliedKillerRole = "Survivor"
                                end
                            end
                        elseif matchRole == "Killer" then
                            if vdESPState.lastAppliedEXRole ~= "Killer"
                                or vdESPState.autoExitEXEnabled
                                or vdESPState.autoLeverEXEnabled
                                or ghostRepairEXEnabled
                                or vdESPState.autoFleeEnabled
                                or vdESPState.fleeKnockEXEnabled
                                or vdESPState.rescueEXEnabled then
                                if vdESPState.applyRoleSurvivorEX("Killer") then
                                    vdESPState.lastAppliedEXRole = "Killer"
                                end
                                vdESPState.autoLeverEXEnabled = false
                                vdESPState.autoExitEXEnabled = false
                                vdESPState.autoLeverEXHoldPos = nil
                                vdESPState.autoLeverEXWantsPriority = false
                                vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1
                                ghostRepairEXEnabled = false
                                vdESPState.autoFleeEnabled = false
                                vdESPState.fleeKnockEXEnabled = false
                                vdESPState.rescueEXEnabled = false
                            end
                            if vdESPState.autoKillerEXEnabled and vdESPState.lastAppliedKillerRole ~= "Killer" and (tick() - (vdESPState.matchStartTime or 0)) >= 0.35 then
                                if vdESPState.applyRoleKillerEX("Killer") then
                                    vdESPState.lastAppliedKillerRole = "Killer"
                                end
                            end
                        end
                    end

                    if matchRole == "Killer" then
                        -- Detect Killer match finish when all living survivors are gone (dead/sacrificed/escaped)
                        local livingCount = vdESPState.countLivingMatchSurvivors()
                        if livingCount > 0 then
                            vdESPState.killerSawLivingSurvivor = true
                            vdESPState.killerNoSurvivorsSince = 0
                        elseif vdESPState.killerSawLivingSurvivor and (tick() - (vdESPState.matchStartTime or 0)) >= 5.0 then
                            if vdESPState.killerNoSurvivorsSince == 0 then
                                vdESPState.killerNoSurvivorsSince = tick()
                            elseif (tick() - vdESPState.killerNoSurvivorsSince) >= 2.2 then
                                vdESPState.matchFinishedHandled = true
                                vdESPState.matchActiveRole = nil
                                vdESPState.lastAppliedKillerRole = nil
                                vdESPState.lastAppliedEXRole = nil
                                vdESPState.shutdownAllEXOnMatchEnd("All survivors finished! Auto Catch EX turned OFF.")
                            end
                        end
                    end
                end
            end

            if autoRoleAdaptEnabled then
                -- NEVER override or shut down active features manually enabled by the user!
                if autoCatchEnabled or autoCatchEXEnabled or autoAimSurvivorEnabled or autoHitSurvivorEnabled or autoHookSurvivorEnabled then
                    -- Killer automation is actively in use
                    lastDetectedRole = "Killer"
                elseif autoRepairEnabled or ghostRepairEnabled or ghostRepairEXEnabled or autoPalletEnabled or autoParryEnabled or autoDodgeEnabled or autoSaveEnabled or (vdESPState and (vdESPState.autoFleeEnabled or vdESPState.rescueEXEnabled or vdESPState.fleeKnockEXEnabled or vdESPState.autoLeverEXEnabled or vdESPState.autoExitEXEnabled)) then
                    -- Survivor automation is actively in use
                    lastDetectedRole = "Survivor"
                else
                    local isKiller = isPlayerKiller and isPlayerKiller()
                    local currentRole = isKiller and "Killer" or "Survivor"

                    if currentRole ~= lastDetectedRole then
                        lastDetectedRole = currentRole
                        if currentRole == "Killer" then
                            repairSession = (repairSession or 0) + 1
                            ghostRepairSession = (ghostRepairSession or 0) + 1
                            ghostRepairEXSession = (ghostRepairEXSession or 0) + 1
                            saveSession = (saveSession or 0) + 1
                            palletSession = (palletSession or 0) + 1
                            parrySession = (parrySession or 0) + 1
                            dodgeSession = (dodgeSession or 0) + 1
                            if ghostRepairEnabled then
                                ghostRepairEnabled = false
                                local stopGR = vdESPState and vdESPState.stopGhostRepair
                                if stopGR then pcall(stopGR) end
                            end
                            if ghostRepairEXEnabled then ghostRepairEXEnabled = false if stopGhostRepairEX then pcall(stopGhostRepairEX) end end
                            autoRepairEnabled = false
                            autoDodgeEnabled = false
                            autoPalletEnabled = false
                            autoParryEnabled = false
                            autoSaveEnabled = false
                            if vdESPState then
                                vdESPState.autoFleeEnabled = false
                                vdESPState.autoFleeBlocking = false
                                vdESPState.autoFleePauseUntil = 0
                                vdESPState.autoFleeSession = (vdESPState.autoFleeSession or 0) + 1
                                vdESPState.fleeKnockEXEnabled = false
                                vdESPState.fleeKnockEXBlocking = false
                                vdESPState.fleeKnockEXSession = (vdESPState.fleeKnockEXSession or 0) + 1
                                vdESPState.rescueEXEnabled = false
                                vdESPState.rescueEXHoldPos = nil
                                vdESPState.rescueEXPaused = false
                                vdESPState.rescueEXWantsPriority = false
                                vdESPState.rescueEXSession = (vdESPState.rescueEXSession or 0) + 1
                                vdESPState.autoLeverEXEnabled = false
                                vdESPState.autoExitEXEnabled = false
                                vdESPState.autoLeverEXHoldPos = nil
                                vdESPState.autoLeverEXPaused = false
                                vdESPState.autoLeverEXWantsPriority = false
                                vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1
                            end
                        elseif currentRole == "Survivor" then
                            catchSession = (catchSession or 0) + 1
                            autoCatchEnabled = false
                            autoCatchEXEnabled = false
                            autoHookSurvivorEnabled = false
                            autoAimSurvivorEnabled = false
                            autoHitSurvivorEnabled = false
                            currentKillerTarget = nil
                            if updateKillerAim then updateKillerAim() end
                        end
                    end
                end
            end
        end)
        task.wait(0.5)
    end
end)


local HttpService = game:GetService("HttpService")
local VirtualInputManager = nil
pcall(function()
    VirtualInputManager = game:GetService("VirtualInputManager")
end)

-- Remote access helper (Expanded with Collision & Mechanics from the dump.lua)
getVDRemotes = function()
    local remotes = ReplicatedStorage:FindFirstChild("Remotes")
    if not remotes then return {} end
    return {
        Generator = remotes:FindFirstChild("Generator"),
        Healing = remotes:FindFirstChild("Healing"),
        Pallet = remotes:FindFirstChild("Pallet"),
        Window = remotes:FindFirstChild("Window"),
        Carry = remotes:FindFirstChild("Carry"),
        Attacks = remotes:FindFirstChild("Attacks"),
        Killers = remotes:FindFirstChild("Killers"),
        Exit = remotes:FindFirstChild("Exit"),
        Collision = remotes:FindFirstChild("Collision"),
        Mechanics = remotes:FindFirstChild("Mechanics"),
        Chase = remotes:FindFirstChild("Chase")
    }
end

-- Resilient & cached helper to locate DisableCollision remote (never spams ReplicatedStorage:GetDescendants)
local function getDisableCollisionRemote()
    local cached = vdESPState and vdESPState.remoteCache and vdESPState.remoteCache.DisableCollision
    if cached and cached.Parent then return cached end

    local remotes = ReplicatedStorage:FindFirstChild("Remotes")
    if remotes then
        local col = remotes:FindFirstChild("Collision")
        if col and col:FindFirstChild("DisableCollision") then
            if vdESPState and vdESPState.remoteCache then
                vdESPState.remoteCache.DisableCollision = col.DisableCollision
            end
            return col.DisableCollision
        end
    end

    local now = tick()
    local lastScan = (vdESPState and vdESPState.remoteScanCooldown and vdESPState.remoteScanCooldown.DisableCollision) or 0
    if (now - lastScan) < 8.0 then return nil end
    if vdESPState and vdESPState.remoteScanCooldown then
        vdESPState.remoteScanCooldown.DisableCollision = now
    end

    for _, desc in ipairs(ReplicatedStorage:GetDescendants()) do
        if desc.Name == "DisableCollision" and (desc:IsA("RemoteEvent") or desc:IsA("UnreliableRemoteEvent")) then
            if vdESPState and vdESPState.remoteCache then
                vdESPState.remoteCache.DisableCollision = desc
            end
            return desc
        end
    end
    return nil
end

-- Resilient & cached helper to locate EnableCollision remote
local function getEnableCollisionRemote()
    local cached = vdESPState and vdESPState.remoteCache and vdESPState.remoteCache.EnableCollision
    if cached and cached.Parent then return cached end

    local remotes = ReplicatedStorage:FindFirstChild("Remotes")
    if remotes then
        local col = remotes:FindFirstChild("Collision")
        if col and col:FindFirstChild("EnableCollision") then
            if vdESPState and vdESPState.remoteCache then
                vdESPState.remoteCache.EnableCollision = col.EnableCollision
            end
            return col.EnableCollision
        end
    end

    local now = tick()
    local lastScan = (vdESPState and vdESPState.remoteScanCooldown and vdESPState.remoteScanCooldown.EnableCollision) or 0
    if (now - lastScan) < 8.0 then return nil end
    if vdESPState and vdESPState.remoteScanCooldown then
        vdESPState.remoteScanCooldown.EnableCollision = now
    end

    for _, desc in ipairs(ReplicatedStorage:GetDescendants()) do
        if desc.Name == "EnableCollision" and (desc:IsA("RemoteEvent") or desc:IsA("UnreliableRemoteEvent")) then
            if vdESPState and vdESPState.remoteCache then
                vdESPState.remoteCache.EnableCollision = desc
            end
            return desc
        end
    end
    return nil
end

-- Resilient & cached helper to locate Mechanics.ChangeAttribute remote
local function getChangeAttributeRemote()
    local cached = vdESPState and vdESPState.remoteCache and vdESPState.remoteCache.ChangeAttribute
    if cached and cached.Parent then return cached end

    local remotes = ReplicatedStorage:FindFirstChild("Remotes")
    if remotes then
        local mech = remotes:FindFirstChild("Mechanics")
        if mech and mech:FindFirstChild("ChangeAttribute") then
            if vdESPState and vdESPState.remoteCache then
                vdESPState.remoteCache.ChangeAttribute = mech.ChangeAttribute
            end
            return mech.ChangeAttribute
        end
    end

    local now = tick()
    local lastScan = (vdESPState and vdESPState.remoteScanCooldown and vdESPState.remoteScanCooldown.ChangeAttribute) or 0
    if (now - lastScan) < 8.0 then return nil end
    if vdESPState and vdESPState.remoteScanCooldown then
        vdESPState.remoteScanCooldown.ChangeAttribute = now
    end

    for _, desc in ipairs(ReplicatedStorage:GetDescendants()) do
        if desc.Name == "ChangeAttribute" and (desc:IsA("RemoteEvent") or desc:IsA("UnreliableRemoteEvent")) then
            if vdESPState and vdESPState.remoteCache then
                vdESPState.remoteCache.ChangeAttribute = desc
            end
            return desc
        end
    end
    return nil
end

local function fireDisableCollision()
    local r = getDisableCollisionRemote()
    if r then
        pcall(function() r:FireServer() end)
    end
end

local function fireEnableCollision()
    local r = getEnableCollisionRemote()
    if r then
        pcall(function() r:FireServer() end)
    end
end

local function fireChangeAttribute(attrName, val)
    local r = getChangeAttributeRemote()
    if r then
        pcall(function() r:FireServer(attrName, val) end)
    end
end

vdESPState.fireDisableCollision = fireDisableCollision
vdESPState.fireEnableCollision = fireEnableCollision
vdESPState.fireChangeAttribute = fireChangeAttribute

-- ============================================================
-- CORE MATCH, ROLE & ENTITY RECOGNITION ENGINE
-- ============================================================
-- Unified authoritative system ensuring 100% accurate role, team,
-- and entity detection across rounds, respawns, and lobby transitions.

isValidCharacter = function(char)
    if not char or not char.Parent then return false end
    if not char:IsDescendantOf(workspace) then return false end
    local hum = char:FindFirstChildOfClass("Humanoid")
    local hrp = char:FindFirstChild("HumanoidRootPart")
    if not hum or not hrp or hum.Health <= 0 then return false end
    return true, hum, hrp
end

isEntityInLobbyOrSpectating = function(char, plr)
    if not char and not plr then return true end
    plr = plr or (char and Players:GetPlayerFromCharacter(char))

    local isPlayingTag = char and CollectionService and CollectionService:HasTag(char, "PlayingRound")
    if plr then
        if plr:GetAttribute("InLobby") == true or plr:GetAttribute("Lobby") == true
            or plr:GetAttribute("Spectating") == true or plr:GetAttribute("Spectator") == true
            or plr:GetAttribute("spectate") == true or isTruthyGameAttr(plr, "spectatingplayer")
            or plr:GetAttribute("isspectating") == true or plr:GetAttribute("killerend") == true then
            return true
        end
        if plr:GetAttribute("IsDead") == true or plr:GetAttribute("Sacrificed") == true
            or plr:GetAttribute("HasEscaped") == true or plr:GetAttribute("Escaped") == true
            or isTruthyGameAttr(plr, "RankedFinishOrder") then
            return true
        end
        if plr.Team then
            local tName = plr.Team.Name:lower()
            if (tName:find("spectat") or tName:find("lobby")) and not isPlayingTag then
                -- For local player, also avoid flagging Lobby if active match HUD/gameplay attributes are running
                if plr ~= player or not isLocalInActiveRoundUIOrTag(char) then
                    return true
                end
            end
        end
    end

    if char then
        if char:GetAttribute("InLobby") == true or char:GetAttribute("Lobby") == true
            or char:GetAttribute("Spectating") == true or char:GetAttribute("Spectator") == true
            or char:GetAttribute("spectate") == true
            or char:GetAttribute("isspectating") == true or char:GetAttribute("killerend") == true then
            return true
        end
        if char:GetAttribute("IsDead") == true or char:GetAttribute("Sacrificed") == true
            or char:GetAttribute("HasEscaped") == true or char:GetAttribute("Escaped") == true
            or isTruthyGameAttr(char, "RankedFinishOrder") then
            return true
        end
        local lobby = workspace:FindFirstChild("Lobby")
        if lobby and char:IsDescendantOf(lobby) then
            return true
        end
    end

    return false
end
local isSurvivorInLobby = isEntityInLobbyOrSpectating

isCharacterHooked = function(char)
    if not char or not char.Parent then return false end

    -- 1. Direct authoritative game attribute set by server when survivor is hung on a hook
    if char:GetAttribute("IsHooked") == true or char:GetAttribute("isHooked") == true or char:GetAttribute("Hooked") == true then
        return true
    end

    -- 2. Physical MeatHook Weld verification:
    -- HumanoidRootPart welded to a HookPoint inside workspace.Map.Hooks
    local hrp = char:FindFirstChild("HumanoidRootPart")
    if hrp then
        for _, joint in ipairs(hrp:GetJoints()) do
            local other = (joint.Part0 == hrp) and joint.Part1 or joint.Part0
            if other and other:IsA("BasePart") then
                local hookModel = other:FindFirstAncestorOfClass("Model")
                if hookModel and (hookModel.Name:lower():find("hook") or (hookModel.Parent and hookModel.Parent.Name:lower() == "hooks")) then
                    if (hrp.Position - other.Position).Magnitude <= 5.0 then
                        return true
                    end
                end
            end
        end
    end

    -- 3. Model parented directly inside a Hook model in Map.Hooks
    local p = char.Parent
    if p and p:IsA("Model") and p.Name:lower():find("hook") then
        local grandParent = p.Parent
        if grandParent and grandParent.Name:lower() == "hooks" then
            return true
        end
    end

    return false
end

isCharacterKnocked = function(char)
    if not char or not char.Parent then return false end

    -- 1. Direct authoritative game attributes set by server on downed crawling survivors
    if char:GetAttribute("Knocked") == true or char:GetAttribute("isKnocked") == true
        or char:GetAttribute("Downed") == true or char:GetAttribute("isDowned") == true
        or char:GetAttribute("Down") == true or char:GetAttribute("Crawling") == true
        or char:GetAttribute("BleedingOut") == true then
        return true
    end

    -- 2. CollectionService tags
    if CollectionService and (CollectionService:HasTag(char, "Knocked") or CollectionService:HasTag(char, "Downed")) then
        return true
    end

    -- 3. ValueObject children (strictly verify BoolValue.Value == true)
    local kChild = char:FindFirstChild("Knocked") or char:FindFirstChild("Downed") or char:FindFirstChild("downed")
    if kChild then
        if kChild:IsA("BoolValue") then
            if kChild.Value == true then return true end
        end
    end

    -- 4. Health threshold from game dump v2 (SURVIVOR_HEALTH_THRESHOLD = 20)
    local hum = char:FindFirstChildOfClass("Humanoid")
    if hum and hum.Health > 0 and hum.Health <= 20 then
        return true
    end

    -- 5. PlatformStand / Physics state when ragdolled or crawling on floor (only if damaged)
    if hum and hum.Health > 0 and hum.Health <= 50 and (hum.PlatformStand or hum:GetState() == Enum.HumanoidStateType.Physics) then
        return true
    end

    return false
end

-- Helper to detect if Killer is currently carrying a survivor on shoulder
isKillerCarrying = (function()
    local function isCarryFlagTruthy(val)
        if val == true then return true end
        if type(val) == "string" then
            local trimmed = val:gsub("^%s+", ""):gsub("%s+$", ""):lower()
            return trimmed ~= "" and trimmed ~= "false" and trimmed ~= "none" and trimmed ~= "nil" and trimmed ~= "0"
        end
        if typeof(val) == "Instance" then
            return true
        end
        return false
    end

    local function hasNonEmptyCarryChild(char)
        for _, cname in ipairs({ "CarriedSurvivor", "Carry" }) do
            local ch = char:FindFirstChild(cname)
            if ch then
                if ch:IsA("ObjectValue") then
                    if ch.Value ~= nil then return true end
                elseif ch:IsA("BoolValue") then
                    if ch.Value == true then return true end
                elseif ch:IsA("StringValue") then
                    if isCarryFlagTruthy(ch.Value) then return true end
                elseif ch:IsA("Model") and ch:FindFirstChildOfClass("Humanoid") then
                    return true
                end
            end
        end
        return false
    end

    local function isSurvivorCarriedFlag(sChar)
        return sChar:GetAttribute("IsCarried") == true
            or sChar:GetAttribute("isCarried") == true
            or sChar:GetAttribute("BeingCarried") == true
    end

    return function(char)
        char = char or player.Character
        if not char or not char.Parent then return false end
        if char:GetAttribute("IsCarrying") == true
            or char:GetAttribute("isCarrying") == true
            or isCarryFlagTruthy(char:GetAttribute("killercarry"))
            or isCarryFlagTruthy(char:GetAttribute("BeingCarried"))
            or hasNonEmptyCarryChild(char) then
            return true
        end

        local kHrp = char:FindFirstChild("HumanoidRootPart")
        for _, plr in ipairs(Players:GetPlayers()) do
            local sChar = plr.Character
            if sChar and sChar ~= char and sChar.Parent and isSurvivorCarriedFlag(sChar) then
                local sHrp = sChar:FindFirstChild("HumanoidRootPart")
                if not kHrp or not sHrp or (sHrp.Position - kHrp.Position).Magnitude <= 12 then
                    return true
                end
            end
        end

        if trackedSurvivors then
            for sChar, _ in pairs(trackedSurvivors) do
                if sChar and sChar.Parent and sChar ~= char and isSurvivorCarriedFlag(sChar) then
                    local sHrp = sChar:FindFirstChild("HumanoidRootPart")
                    if not kHrp or not sHrp or (sHrp.Position - kHrp.Position).Magnitude <= 12 then
                        return true
                    end
                end
            end
        end

        return false
    end
end)()

-- Helper to detect if Killer is currently stunned, blinded, or immobilized by survivor items/pallets
isKillerStunnedOrLocked = function(char)
    if not char or not char.Parent then return false end

    -- 1. Game attributes set by Violence District on actual stun/blind/shot
    if char:GetAttribute("isStunned") == true 
        or char:GetAttribute("IsStunned") == true 
        or char:GetAttribute("Stunned") == true 
        or char:GetAttribute("Blinded") == true 
        or char:GetAttribute("Stun") == true then
        return true
    end

    -- 2. CollectionService stun tags
    if CollectionService and (CollectionService:HasTag(char, "Stunned") or CollectionService:HasTag(char, "Stun")) then
        return true
    end

    -- 3. Stun child marker instances
    if char:FindFirstChild("Stunned") or char:FindFirstChild("Stun") then
        return true
    end

    -- 4. Humanoid physical states during knockdown/stun
    local hum = char:FindFirstChildOfClass("Humanoid")
    if hum and (hum.PlatformStand or hum.Sit) then
        return true
    end

    return false
end

-- Helper to detect if target survivor is currently parrying (ParryingDagger) or blocking (RiotShield)
isSurvivorParryingOrShielded = function(sChar)
    if not sChar or not sChar.Parent then return false end

    if sChar:GetAttribute("isParrying") == true 
        or sChar:GetAttribute("Parrying") == true 
        or sChar:GetAttribute("IsParrying") == true 
        or sChar:GetAttribute("ShieldActive") == true 
        or sChar:GetAttribute("Blocking") == true then
        return true
    end

    -- Check equipped parry/shield tools
    for _, item in ipairs(sChar:GetChildren()) do
        if item:IsA("Tool") then
            local iName = item.Name:lower()
            if iName:find("parry") or iName:find("dagger") or iName:find("shield") or iName:find("riot") then
                if item:GetAttribute("Active") == true or item:GetAttribute("Blocking") == true or item:GetAttribute("Parrying") == true then
                    return true
                end
            end
        end
    end

    return false
end

isCharacterKiller = function(char, plr)
    local valid, hum, hrp = isValidCharacter(char)
    if not valid then return false end
    plr = plr or Players:GetPlayerFromCharacter(char)

    -- If entity is in Lobby or Spectating, they are not an active Killer in match
    if isEntityInLobbyOrSpectating(char, plr) then
        return false
    end

    -- If checking local player, use comprehensive killer check
    if char == player.Character then
        return (isPlayerKiller and isPlayerKiller()) or false
    end

    -- RANKED MODE & MATCH GUARANTEE:
    -- In a 1v4 match, if the local player IS the Killer, NO other character can be the Killer!
    if isPlayerKiller and isPlayerKiller() then
        return false
    end

    -- 1. Explicit Team verification
    if plr and plr.Team then
        local tName = plr.Team.Name:lower()
        if tName == "survivors" or tName:find("survivor") then
            return false
        end
        if tName == "killer" or tName:find("killer") or tName:find("slasher") then
            return true
        end
        if tName:find("spectat") or tName:find("lobby") then
            return false
        end
    end

    -- 2. Survivor-exclusive Role, Tags, & interaction state attributes
    local sRole = (plr and plr:GetAttribute("Role")) or char:GetAttribute("Role")
    if type(sRole) == "string" and sRole:lower():find("survivor") then
        return false
    end
    if CollectionService and (CollectionService:HasTag(char, "Survivor") or CollectionService:HasTag(char, "Survivors")
        or (plr and (CollectionService:HasTag(plr, "Survivor") or CollectionService:HasTag(plr, "Survivors")))) then
        return false
    end
    if char:GetAttribute("isRepairing") == true 
        or char:GetAttribute("isHealing") == true 
        or char:GetAttribute("isDroppingPallet") == true 
        or char:GetAttribute("isUnhooking") == true 
        or char:GetAttribute("isExiting") == true 
        or char:GetAttribute("isSliding") == true 
        or char:GetAttribute("HookCount") ~= nil
        or isCharacterHooked(char) 
        or isCharacterKnocked(char) then
        return false
    end

    -- 3. Dedicated Killer Attributes (strict boolean == true, never ~= nil on false defaults)
    if char:GetAttribute("Butcher") == true 
        or char:GetAttribute("ChainBusy") == true 
        or char:GetAttribute("Frenzy") == true 
        or char:GetAttribute("Pursuit") == true 
        or char:GetAttribute("Stalker") == true 
        or char:GetAttribute("Hidden") == true 
        or char:GetAttribute("Stealth") == true 
        or char:GetAttribute("Veil") == true 
        or char:GetAttribute("isAttacking") == true 
        or char:GetAttribute("isLunging") == true 
        or char:GetAttribute("Killer") == true 
        or char:GetAttribute("IsKiller") == true then
        return true
    end

    -- 4. CollectionService tags
    if CollectionService:HasTag(char, "Killer") or CollectionService:HasTag(char, "Killers") then
        return true
    end
    if plr and (CollectionService:HasTag(plr, "Killer") or CollectionService:HasTag(plr, "Killers")) then
        return true
    end

    -- 5. Equipped weapons / tools characteristic of Killers (exclude Survivor items)
    for _, item in ipairs(char:GetChildren()) do
        if item:IsA("Tool") then
            local iName = item.Name:lower()
            local isSurvivorTool = iName:find("parry") or iName:find("dagger") or iName:find("shield")
                or iName:find("medkit") or iName:find("bandage") or iName:find("toolbox") or iName:find("flashlight")
            if not isSurvivorTool and (iName:find("cleaver") or iName:find("machete") or iName:find("chainsaw") or iName:find("knife") or iName:find("killerweapon") or iName:find("beartrap") or iName:find("axe") or iName:find("blade")) then
                return true
            end
        end
    end

    -- 6. Playing Killer attack animations
    local animator = hum:FindFirstChildOfClass("Animator")
    if animator then
        for _, track in ipairs(animator:GetPlayingAnimationTracks()) do
            local animName = track.Name:lower()
            if animName:find("attack") or animName:find("slash") or animName:find("lunge") or animName:find("machete") or animName:find("chainsaw") then
                return true
            end
        end
    end

    -- 7. Held items in hand or back (cached 1.5s per character to eliminate per-frame GetDescendants spikes)
    local nowClock = tick()
    local scanEntry = vdESPState and vdESPState.killerWeaponScanCache and vdESPState.killerWeaponScanCache[char]
    if scanEntry and nowClock < scanEntry.exp then
        if scanEntry.res then return true end
    else
        local foundWeapon = false
        for _, desc in ipairs(char:GetDescendants()) do
            if desc:IsA("BasePart") then
                local dName = desc.Name:lower()
                if dName == "cleaver" or dName == "machete" or dName == "chainsaw" or dName == "killerweapon" or dName:find("slasherknife") then
                    foundWeapon = true
                    break
                end
            end
        end
        if vdESPState and vdESPState.killerWeaponScanCache then
            vdESPState.killerWeaponScanCache[char] = { res = foundWeapon, exp = nowClock + 1.5 }
        end
        if foundWeapon then
            return true
        end
    end

    -- 8. Known killer model names in workspace (ONLY for NPC models where plr is nil!)
    if not plr then
        local cName = char.Name:lower()
        local killerModelNames = { "butcher", "slasher", "jason", "abysswalker", "cure", "veil", "stalker", "hidden", "masked", "killer" }
        for _, kName in ipairs(killerModelNames) do
            if cName == kName or cName:find(kName) then
                return true
            end
        end
    end

    -- 9. Killer specific child objects/scripts
    if char:FindFirstChild("CancelVault") or char:FindFirstChild("Damageviz") or char:FindFirstChild("RedStain") or char:FindFirstChild("KillerHitbox") then
        return true
    end

    return false
end

getKiller = function()
    local myChar = player.Character

    -- If local player is the Killer, return their character directly!
    if isPlayerKiller and isPlayerKiller() then
        return myChar
    end

    local now = tick()
    local cached = vdESPState and vdESPState.cachedKillerChar
    if cached ~= nil and now < ((vdESPState and vdESPState.cachedKillerExpire) or 0) then
        if cached and cached.Parent and cached ~= myChar and cached:IsDescendantOf(workspace) then
            local cPlr = Players:GetPlayerFromCharacter(cached)
            if not isEntityInLobbyOrSpectating(cached, cPlr) then
                return cached
            end
        end
        vdESPState.cachedKillerChar = nil
    elseif vdESPState and vdESPState.cachedKillerNullExpire and now < vdESPState.cachedKillerNullExpire then
        return nil
    end

    -- 1. Check all other players in Players
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and plr.Character ~= myChar then
            if isCharacterKiller(plr.Character, plr) then
                if vdESPState then
                    vdESPState.cachedKillerChar = plr.Character
                    vdESPState.cachedKillerExpire = now + 1.5
                    vdESPState.cachedKillerNullExpire = 0
                end
                return plr.Character
            end
        end
    end

    -- 2. Check CollectionService "Killer" tagged objects (models in workspace)
    local taggedKiller = nil
    pcall(function()
        for _, obj in ipairs(CollectionService:GetTagged("Killer")) do
            if obj and obj:IsA("Model") and obj ~= myChar and obj:IsDescendantOf(workspace) then
                if isCharacterKiller(obj) then
                    taggedKiller = obj
                    break
                end
            end
        end
    end)
    if taggedKiller then
        if vdESPState then
            vdESPState.cachedKillerChar = taggedKiller
            vdESPState.cachedKillerExpire = now + 1.5
            vdESPState.cachedKillerNullExpire = 0
        end
        return taggedKiller
    end

    -- 3. Check workspace top-level models
    for _, obj in ipairs(workspace:GetChildren()) do
        if obj:IsA("Model") and obj ~= myChar and obj:IsDescendantOf(workspace) and not Players:GetPlayerFromCharacter(obj) then
            if isCharacterKiller(obj) then
                if vdESPState then
                    vdESPState.cachedKillerChar = obj
                    vdESPState.cachedKillerExpire = now + 1.5
                    vdESPState.cachedKillerNullExpire = 0
                end
                return obj
            end
        end
    end

    if vdESPState then
        vdESPState.cachedKillerChar = nil
        vdESPState.cachedKillerExpire = 0
        vdESPState.cachedKillerNullExpire = now + 0.30
    end
    return nil
end

-- Authoritative survivor verification: Strictly excludes Killer, Lobby, and Spectators.
isCharacterSurvivor = function(char, plr)
    local valid, hum, hrp = isValidCharacter(char)
    if not valid then return false end
    if char == player.Character then return false end
    plr = plr or Players:GetPlayerFromCharacter(char)

    -- Exclude Lobby/Spectator fast
    if isEntityInLobbyOrSpectating(char, plr) then
        return false
    end

    -- Fast explicit team verification before expensive scans
    if plr and plr.Team then
        local tName = plr.Team.Name:lower()
        if tName == "killer" or tName:find("killer") or tName:find("slasher") then
            return false
        end
        if tName == "survivors" or tName:find("survivor") then
            return true
        end
    end

    -- Under no circumstance can the Killer be classified as a Survivor
    if isCharacterKiller(char, plr) then
        return false
    end
    local currentKiller = getKiller and getKiller()
    if currentKiller and (char == currentKiller or (plr and Players:GetPlayerFromCharacter(currentKiller) == plr)) then
        return false
    end

    -- RANKED MODE GUARANTEE:
    -- If local player is the Killer, any other living character in workspace not in lobby IS a Survivor!
    if isPlayerKiller and isPlayerKiller() then
        return true
    end

    -- CollectionService tags
    if CollectionService:HasTag(char, "Survivor") or CollectionService:HasTag(char, "Survivors") then
        return true
    end
    if plr and (CollectionService:HasTag(plr, "Survivor") or CollectionService:HasTag(plr, "Survivors")) then
        return true
    end

    -- Any other living player character in workspace not in lobby/spectator and not the killer IS a survivor!
    if plr and plr ~= player then
        return true
    end

    -- Characteristic survivor interaction attributes for non-player models
    if char:GetAttribute("isRepairing") ~= nil 
        or char:GetAttribute("isHealing") ~= nil 
        or char:GetAttribute("isVaulting") ~= nil 
        or char:GetAttribute("isSliding") ~= nil 
        or char:GetAttribute("isDroppingPallet") ~= nil 
        or char:GetAttribute("isUnhooking") ~= nil 
        or char:GetAttribute("isExiting") ~= nil 
        or char:GetAttribute("Sprinting") ~= nil 
        or isCharacterHooked(char) 
        or isCharacterKnocked(char) then
        return true
    end

    return false
end

-- ============================================================
-- GLOBAL MATCH RESET & ESP CLEANUP HANDLER
-- ============================================================
-- Whenever a round finishes or a player respawns, wipes all stale
-- BillboardGuis and Highlights across the entire workspace to prevent
-- old roles from lingering into subsequent games.

-- trackedSurvivors and cleanSurvivorESP initialized at top level
local cleanKillerESP = nil
local cleanGenESP = nil
local lastCapturedRepairRequestId = nil
local lastCapturedGenModel = nil
local lastCapturedGenPoint = nil
local lastCapturedHealRequestId = nil

-- Standalone camera and movement unlocker
local function unlockCameraAndMovement()
    pcall(function()
        local myChar = player.Character
        if myChar then
            myChar:SetAttribute("overridelookscript", false)
            myChar:SetAttribute("CamAnimLock", false)
            myChar:SetAttribute("previewfreezelook", false)
            myChar:SetAttribute("Immobile", false)
            local hum = myChar:FindFirstChildOfClass("Humanoid")
            if hum then
                hum.AutoRotate = true
                if hum.WalkSpeed < 8 and not myChar:GetAttribute("Knocked") and not isCharacterKnocked(myChar) and not isCharacterHooked(myChar) then
                    hum.WalkSpeed = 16
                end
            end
            local hrp = myChar:FindFirstChild("HumanoidRootPart")
            if hrp and CollectionService then
                pcall(function() CollectionService:RemoveTag(hrp, "doing action") end)
            end
        end
        pcall(function()
            player:SetAttribute("overridelookscript", false)
            player:SetAttribute("CamAnimLock", false)
            player:SetAttribute("previewfreezelook", false)
            UserInputService.ModalEnabled = false
        end)
        local cam = workspace.CurrentCamera
        if cam then
            local myChar = player.Character
            if myChar and not myChar:GetAttribute("Knocked") and not isCharacterHooked(myChar) then
                if cam.CameraType == Enum.CameraType.Scriptable then
                    cam.CameraType = Enum.CameraType.Custom
                end
                local hum = myChar:FindFirstChildOfClass("Humanoid")
                if hum and cam.CameraSubject ~= hum then
                    cam.CameraSubject = hum
                end
            end
        end
    end)
end
vdESPState.unlockCameraAndMovement = unlockCameraAndMovement

local function cleanAllESPs(sweepWorkspace)
    if cleanKillerESP then pcall(cleanKillerESP, false) end
    if cleanSurvivorESP then pcall(cleanSurvivorESP, false) end
    if cleanGenESP then pcall(cleanGenESP) end
    if vdESPState and vdESPState.cleanHookESP then pcall(vdESPState.cleanHookESP, false) end
    -- v1.50 (LEAK FIX): the tracked objects are only the ones this script still knows
    -- about. A highlight / billboard that was parented to a character or a part of a
    -- PREVIOUS map is not in any list anymore - it stays in the workspace for the rest
    -- of the session. The map is rebuilt every match, so those orphans accumulated one
    -- full set per match and the client slowly ran out of memory (the crash the user
    -- saw after a few matches). The sweep removes every leftover ESP visual.
    if sweepWorkspace then
        pcall(function()
            for _, inst in ipairs(workspace:GetDescendants()) do
                local n = inst.Name
                if n == "GenESPHighlight" or n == "GenESPBillboard" or n == "SurvivorESPHighlight"
                    or n == "SurvivorESPBillboard" or n == "KillerESPHighlight" or n == "KillerESPBillboard"
                    or n == "HookESPHighlight" or n == "HookESPBillboard" then
                    pcall(function() inst:Destroy() end)
                end
            end
        end)
    end
end

local function onMatchOrCharacterReset()
    -- v1.50: sweep the workspace as well - the tracked lists only know the objects this
    -- script still owns, the leftovers of the previous map were never removed.
    cleanAllESPs(true)
    -- Drop the stale generator blacklist (it held the previous match's instances).
    completedGenerators = {}
    -- Drop the repair ownership so the next match starts from a clean state.
    repairOwnerToken = nil
    repairOwnerExpiry = 0
    -- Release every self-driven repair animation track (Animation included).
    if vdESPState.stopAllRepairAnimations then
        pcall(function() vdESPState.stopAllRepairAnimations() end)
    end
    currentKillerTarget = nil
    currentRepairPoint = nil
    currentGhostEXPoint = nil
    currentGhostEXModel = nil
    ghostEXHoldPos = nil
    lastDetectedRole = nil
    if vdESPState then
        vdESPState.lastAppliedRole = nil
        vdESPState.lastAppliedEXRole = nil
        vdESPState.lastAppliedKillerRole = nil
        vdESPState.matchActiveRole = nil
        vdESPState.matchFinishedHandled = false
        vdESPState.killerSawLivingSurvivor = false
        vdESPState.killerNoSurvivorsSince = 0
        vdESPState.autoFleeBlocking = false
        vdESPState.autoFleePauseUntil = 0
        vdESPState.autoFleeHoldPos = nil
        vdESPState.fleeKnockEXBlocking = false
        vdESPState.fleeKnockHoldPos = nil
        vdESPState.rescueEXHoldPos = nil
        vdESPState.rescueEXPaused = false
        vdESPState.rescueEXWantsPriority = false
        vdESPState.ghostEXPaused = false
        vdESPState.autoLeverEXHoldPos = nil
        vdESPState.autoLeverEXPaused = false
        vdESPState.autoLeverEXWantsPriority = false
        vdESPState.bigJumpTimestamps = {}
        vdESPState.lastServerAnchorTick = 0
        vdESPState.lastACAnchorTick = 0
        vdESPState.transitMonitoringAnchor = false
        vdESPState.testUndergroundHoldPos = nil
        vdESPState.cachedKillerChar = nil
        vdESPState.cachedKillerExpire = 0
        vdESPState.cachedKillerNullExpire = 0
        vdESPState.killerWeaponScanCache = setmetatable({}, { __mode = "k" })
        vdESPState.skillcheckCachedGui = nil
        vdESPState.skillcheckCachedCheck = nil
        vdESPState.skillcheckLastScanTick = 0
        vdESPState.aimNullSearchUntil = 0
        vdESPState.roleCacheVal = nil
        vdESPState.roleCacheExp = 0
        vdESPState.genEspFallbackTick = 0
        vdESPState.hookEspFallbackTick = 0
        vdESPState._loadingCacheVal = false
        vdESPState._loadingCacheExp = 0
        vdESPState._endedCacheVal = false
        vdESPState._endedCacheExp = 0
        vdESPState.survivorEXApplyToken = (vdESPState.survivorEXApplyToken or 0) + 1
    end
    lastCapturedRepairRequestId = nil
    lastCapturedGenModel = nil
    lastCapturedGenPoint = nil
    lastCapturedHealRequestId = nil
    if unlockCameraAndMovement then unlockCameraAndMovement() end
    if vdESPState and vdESPState.detectRole and vdESPState.detectRole() == "Lobby" then
        if vdESPState.applyRoleKillerEX then
            vdESPState.applyRoleKillerEX("Lobby")
        end
        if vdESPState.hasGlobalMatchEnded and vdESPState.hasGlobalMatchEnded() and vdESPState.shutdownAllEXOnMatchEnd then
            vdESPState.shutdownAllEXOnMatchEnd(nil)
        end
    end
end

-- Shared Anti-Cheat Bypass, Underground Micro-Transit & Safe Map Ground Utilities
pcall(function()
    local CollectionService = game:GetService("CollectionService")

    vdESPState.isLocalCaptured = function(myChar)
        if not myChar or not myChar.Parent then return false end
        if isCharacterHooked and isCharacterHooked(myChar) then
            return true
        end
        local capturedAttrs = {
            "IsHooked", "isHooked", "Hooked",
            "IsCarried", "isCarried", "BeingCarried",
            "Chained", "isChained", "IsChained",
            "ChainGrabbed", "ChainHit", "Grabbed", "Captured", "Pulled"
        }
        for _, attr in ipairs(capturedAttrs) do
            if myChar:GetAttribute(attr) == true then
                return true
            end
        end
        if CollectionService then
            for _, tagName in ipairs({ "Hooked", "Chained", "Carried", "Grabbed", "Captured" }) do
                if CollectionService:HasTag(myChar, tagName) then
                    return true
                end
            end
        end
        local killer = getKiller and getKiller()
        local hrp = myChar:FindFirstChild("HumanoidRootPart")
        if hrp then
            for _, joint in ipairs(hrp:GetJoints()) do
                local other = (joint.Part0 == hrp) and joint.Part1 or joint.Part0
                if other and other:IsA("BasePart") and not other:IsDescendantOf(myChar) then
                    if killer and other:IsDescendantOf(killer) then
                        return true
                    end
                    local m = other:FindFirstAncestorOfClass("Model")
                    local nm = ((m and m.Name or "") .. " " .. other.Name):lower()
                    if nm:find("hook") or nm:find("chain") then
                        return true
                    end
                end
            end
        end
        local nowClock = tick()
        local capCache = vdESPState._capDescCache
        if capCache and capCache.char == myChar and nowClock < (capCache.exp or 0) then
            return capCache.res == true
        end
        local constraintBound = false
        for _, desc in ipairs(myChar:GetDescendants()) do
            if desc:IsA("RopeConstraint") or desc:IsA("AlignPosition") or desc:IsA("SpringConstraint") or desc:IsA("RodConstraint") then
                local hitBound = false
                pcall(function()
                    for _, att in ipairs({ desc.Attachment0, desc.Attachment1 }) do
                        if att and att.Parent and not att:IsDescendantOf(myChar) then
                            if killer and att:IsDescendantOf(killer) then
                                hitBound = true
                                break
                            end
                            local an = att.Parent.Name:lower()
                            if an:find("chain") or an:find("hook") then
                                hitBound = true
                                break
                            end
                        end
                    end
                end)
                if hitBound then
                    constraintBound = true
                    break
                end
            end
        end
        vdESPState._capDescCache = { char = myChar, exp = nowClock + 0.20, res = constraintBound }
        return constraintBound
    end

    local function buildExcludeList(extraExclude)
        local exclude = {}
        local lobby = workspace:FindFirstChild("Lobby")
        if lobby then table.insert(exclude, lobby) end
        local cam = workspace.CurrentCamera
        if cam then table.insert(exclude, cam) end
        for _, p in ipairs(Players:GetPlayers()) do
            if p.Character then
                table.insert(exclude, p.Character)
            end
        end
        if extraExclude then
            if typeof(extraExclude) == "Instance" then
                table.insert(exclude, extraExclude)
            elseif type(extraExclude) == "table" then
                for _, item in ipairs(extraExclude) do
                    if typeof(item) == "Instance" then
                        table.insert(exclude, item)
                    end
                end
            end
        end
        return exclude
    end

    vdESPState.setMovementBypass = function(char, enabled)
        if not char or not char.Parent then return end
        pcall(function()
            if enabled then
                if char:GetAttribute("BypassNoclipAntiCheat") ~= true then
                    char:SetAttribute("BypassNoclipAntiCheat", true)
                end
                if char:GetAttribute("donttrack") ~= true then
                    char:SetAttribute("donttrack", true)
                end
                if (char:GetAttribute("NetTraversalUntil") or 0) < 999999999 then
                    char:SetAttribute("NetTraversalUntil", 999999999)
                end
                if char:GetAttribute("AC_ServerAnchor") ~= nil then
                    char:SetAttribute("AC_ServerAnchor", nil)
                end
            else
                local stillNeeded = noClipEnabled
                    or (ghostRepairEXEnabled and not vdESPState.ghostEXPaused and not vdESPState.ghostEXSurfaceMode)
                    or (vdESPState.rescueEXEnabled and not vdESPState.rescueEXPaused)
                    or ((vdESPState.autoLeverEXEnabled or vdESPState.autoExitEXEnabled) and not vdESPState.autoLeverEXPaused and (vdESPState.autoLeverEXHoldPos ~= nil or vdESPState.autoLeverEXWantsPriority))
                    or (vdESPState.autoFleeHoldPos ~= nil)
                    or (vdESPState.fleeKnockHoldPos ~= nil)
                    or (vdESPState.testUndergroundEnabled == true)
                if not stillNeeded then
                    if char:GetAttribute("BypassNoclipAntiCheat") == true then
                        char:SetAttribute("BypassNoclipAntiCheat", false)
                    end
                    if char:GetAttribute("donttrack") == true then
                        char:SetAttribute("donttrack", false)
                    end
                    if char:GetAttribute("NetTraversalUntil") ~= nil then
                        char:SetAttribute("NetTraversalUntil", nil)
                    end
                end
            end
        end)
    end

    vdESPState.buildMapRayParams = function(extraExclude)
        local rp = RaycastParams.new()
        rp.FilterType = Enum.RaycastFilterType.Exclude
        rp.FilterDescendantsInstances = buildExcludeList(extraExclude)
        rp.IgnoreWater = true
        return rp
    end

    vdESPState.findFloorYBelow = function(x, yStart, z, extraExclude)
        local rp = vdESPState.buildMapRayParams(extraExclude)

        local curOrigin = Vector3.new(x, yStart + 3, z)
        for _ = 1, 4 do
            local hit = workspace:Raycast(curOrigin, Vector3.new(0, -45, 0), rp)
            if not hit or not hit.Instance then break end
            if hit.Instance.CanCollide and not hit.Instance:FindFirstAncestor("Lobby") then
                return hit.Position.Y
            end
            curOrigin = hit.Position + Vector3.new(0, -0.5, 0)
        end
        return nil
    end

    -- Computes where the character must stand for a generator repair.
    -- Ground truth (game dump v2.lua):
    --   * dump 70752  SurvivorConfig.GENERATOR_DETECTION_RADIUS = 4  (3D Magnitude)
    --   * dump 70855  findNearestPoint() uses (point - HRP).Magnitude  + LOS raycast
    --   * dump 72904  the game force-stops the repair beyond GENERATOR_DETECTION_RADIUS + 1 (5 studs, 3D)
    --   * dump 73120  the game's own repair target is CFrame.lookAt(repairPoint.Position, GeneratorBody)
    --                 -> the character ends up EXACTLY on the tagged "GeneratorPoint"
    -- The server validates the repair against the REAL character position, so the requested
    -- depth below the repair point is what decides whether the repair is accepted:
    --   depth 0.1-3.2 : "buried but REACHABLE" (still inside GENERATOR_DETECTION_RADIUS = 4)
    --   depth <= 0.5   : occupy the EXACT repair point position (game-equivalent repair position)
    --
    -- BUG-2 (fix): the repair depth used to start at 7 studs, i.e. FAR outside the radius the
    -- server accepts, so the very first RepairEvent was always rejected and the character just
    -- sat under the floor for ~19s per generator before the ladder climbed back into range.
    -- The repair depth is therefore hard-capped to vdESPState.maxRepairDepth (3.2 studs) for
    -- every REPAIR caller; the deep "travel under the map" positions (auto-flee / killer
    -- travel) keep using the uncapped path because they never repair a generator.
    vdESPState.maxRepairDepth = 3.2
    vdESPState.computeGenUndergroundPoint = function(pt, genModel, desiredBelowPt, cachedFloorY, maxDepth)
        if not pt or not pt.Parent then return nil, nil end
        local depth = tonumber(desiredBelowPt)
        if not depth then
            depth = math.clamp(tonumber(vdESPState and vdESPState.ghostDepthOffset) or 7.0, 5.6, 7.6)
        end
        -- Hard cap: the repair is only accepted while the character is inside
        -- GENERATOR_DETECTION_RADIUS (4 studs, 3D - dump 70752) / the game's own force-stop
        -- radius of 5 studs (dump 72904). Callers that never repair (auto-flee travel) do not
        -- pass a cap and keep their deep positions.
        local cap = 8.2
        if maxDepth ~= nil then
            cap = math.clamp(tonumber(maxDepth) or 8.2, 0, 8.2)
        end
        depth = math.clamp(depth, 0, cap)
        -- Exactly on the repair point: identical to the position the game itself repairs from
        if depth <= 0.5 then
            return Vector3.new(pt.Position.X, pt.Position.Y, pt.Position.Z), cachedFloorY
        end
        local floorY = cachedFloorY
        if not floorY and vdESPState.findFloorYBelow then
            floorY = vdESPState.findFloorYBelow(pt.Position.X, pt.Position.Y, pt.Position.Z, genModel)
        end
        local desiredY = pt.Position.Y - depth
        -- Burial mode only: keep the character hidden under the generator floor
        if depth >= 5.6 and floorY and floorY <= (pt.Position.Y - 0.5) and floorY >= (pt.Position.Y - 4.6) then
            local maxSafeBuriedY = floorY - 3.3
            if desiredY > maxSafeBuriedY then
                desiredY = maxSafeBuriedY
            end
        end
        -- Strictly preserve server RepairEvent vertical range (<= 7.8 studs below RepairPoint)
        local maxReachMinY = pt.Position.Y - 7.8
        if desiredY < maxReachMinY then
            desiredY = maxReachMinY
        end
        return Vector3.new(pt.Position.X, desiredY, pt.Position.Z), floorY
    end

    -- Mirrors the game's own repair state protocol (game dump v2.lua):
    --   dump 73094  script:SetAttribute("isRepairing", true)
    --   dump 73129  script:SetAttribute("RepairRequestId", <GUID>)
    --   dump 73784  the character-local "CheckInterractable" script holds those attributes
    --   dump 73130  RepairEvent:FireServer(repairPoint, true, nil, requestId, character)
    --
    -- CRITICAL (bug fix): "RepairRequestId" MUST be written to the character-local
    -- "CheckInterractable" script, NOT to the character. The game only plays the repair
    -- animation when the requestId echoed by the server matches the one stored on that
    -- script (dump 75274: `if p439 and motherscript:GetAttribute("RepairRequestId") ~= p439
    -- then return end`), and the repair animation is the ONLY thing that reports progress to
    -- the server (`RepairVFX:FireServer()` on the animation's "spark" marker, dump 76338).
    -- Writing the id to the character instead (the game never reads that) made the server's
    -- RepairAnim be ignored, so no animation, no RepairVFX, no generator progress.
    -- The game also re-reads the id from that script when it reports a skillcheck failure
    -- (dump 76386), so keeping both in sync is the protocol-correct behaviour.
    vdESPState.applyGameRepairAttributes = function(char, requestId, isRepairing)
        if not char then return end
        local active = (isRepairing == true)
        pcall(function()
            local inter = char:FindFirstChild("CheckInterractable") or char:FindFirstChild("motherscript")
            if inter then
                inter:SetAttribute("isRepairing", active)
                if active and type(requestId) == "string" and requestId ~= "" then
                    inter:SetAttribute("RepairRequestId", requestId)
                elseif not active then
                    inter:SetAttribute("RepairRequestId", nil)
                end
            end
            -- The server mirrors the action state onto the character (the script detects a
            -- Survivor through character.isRepairing), so keep the character copy in sync too.
            char:SetAttribute("isRepairing", active)
            if active and type(requestId) == "string" and requestId ~= "" then
                char:SetAttribute("RepairRequestId", requestId)
            elseif not active then
                char:SetAttribute("RepairRequestId", nil)
            end
        end)
    end

    -- Keeps the "Auto Return to Surface" behaviour and its UI toggle in sync.
    -- Used by the Survivor role auto-apply.
    --
    -- `force = true` means "the Survivor role auto-apply demands this ON".
    -- The Survivor feature buries the character UNDERGROUND (Underground Repair EX /
    -- Underground Ghost Repair). If "Auto Return to Surface" were left OFF the player
    -- would be stuck under the floor with no way back up - so the Survivor auto-apply
    -- always forces the behaviour ON when it activates the Survivor feature.
    --
    -- BUG (v1.49): the auto-apply only ever "filled in the default" and honoured the
    -- current switch state, so the switch was frequently left OFF (or stale after the
    -- v1.47 WindUI Set-slot bug) and the Survivor automation ran while the character
    -- could not come back up. The explicit user choice is still honoured for every
    -- LATER manual click - it is only the automatic Survivor apply that forces ON.
    vdESPState.applyAutoReturnSurface = function(desired, force)
        local want = (desired ~= false)
        local tgl = vdESPState.autoReturnSurfaceToggle
        if not force then
            if vdESPState.autoReturnSurfaceUserChoice ~= nil then
                -- The user made an explicit choice -> never fight it.
                want = (vdESPState.autoReturnSurfaceUserChoice == true)
            elseif tgl and tgl.Value ~= nil then
                -- No explicit choice yet -> keep whatever the switch currently shows
                -- (its Default is true, so this is ON unless the user changed it).
                want = (tgl.Value == true)
            end
        end
        -- Mark the state we are about to push so the toggle Callback can tell an
        -- automatic push apart from a real user click.
        vdESPState._autoReturnPushedState = want
        vdESPState.setToggleSafe(tgl, want)
        ghostAutoReturn = want
        return want
    end

    -- ADAPTIVE REPAIR DEPTH LADDER (studs BELOW the tagged "GeneratorPoint")
    -- Shared by "Underground Ghost Repair" and "Underground Repair Generator EX".
    -- The server validates a repair against the REAL character position: the game itself only
    -- allows a repair to start within GENERATOR_DETECTION_RADIUS (4 studs, 3D) of the repair
    -- point and force-stops it beyond 5 studs (game dump v2.lua:70752, 70855, 72904), and the
    -- game's own repair position is exactly the repair point (dump 73120).
    -- BUG-2 (fix): the ladder used to start at 7.0 studs - OUTSIDE the acceptance radius - so
    -- the first RepairEvent of every generator was always rejected and the character just idled
    -- under the floor for ~19s before the ladder climbed back into range. The ladder now starts
    -- INSIDE the radius (3.2 studs below the repair point, still "underground") and only climbs
    -- further if the generator still does not progress.
    vdESPState.repairDepthLadder = { 3.2, 2.8, 2.4, 2.0, 1.6, 1.2, 0.8, 0.4, 0.0 }
    vdESPState.repairDepthIndex = 1
    vdESPState.repairDepth = function()
        return vdESPState.repairDepthLadder[math.clamp(vdESPState.repairDepthIndex, 1, #vdESPState.repairDepthLadder)] or 0.0
    end
    vdESPState.repairDepthStepShallower = function()
        if vdESPState.repairDepthIndex < #vdESPState.repairDepthLadder then
            vdESPState.repairDepthIndex = vdESPState.repairDepthIndex + 1
            return true
        end
        return false
    end
    vdESPState.repairDepthReset = function()
        vdESPState.repairDepthIndex = 1
    end
    vdESPState.repairDepthExhausted = function()
        return vdESPState.repairDepthIndex >= #vdESPState.repairDepthLadder
    end

    vdESPState.scoreEscapeRoute = function(myPos, candPos, kPos, minSafeDist)
        local seg = Vector3.new(candPos.X - myPos.X, 0, candPos.Z - myPos.Z)
        local travelDist = seg.Magnitude
        local endKDist = (candPos - kPos).Magnitude
        local kFlat = Vector3.new(kPos.X - myPos.X, 0, kPos.Z - myPos.Z)
        local endKFlat = Vector3.new(candPos.X - kPos.X, 0, candPos.Z - kPos.Z).Magnitude

        local pathClearance = endKFlat
        local awayDot = 0
        if travelDist >= 0.5 then
            local t = math.clamp(kFlat:Dot(seg) / math.max(seg:Dot(seg), 0.001), 0, 1)
            local closestOffset = kFlat - (seg * t)
            pathClearance = closestOffset.Magnitude
            if kFlat.Magnitude >= 0.5 then
                awayDot = seg.Unit:Dot((-kFlat).Unit)
            end
        end

        local safeReq = minSafeDist or 100
        local score = math.min(endKDist, safeReq + 45) * 1.15
        if endKDist > safeReq then
            score = score + (endKDist - safeReq) * 0.25
        else
            score = score - (safeReq - endKDist) * 2.2
        end
        score = score + math.min(pathClearance, 115) * 1.75 + (awayDot * 50) - (travelDist * 0.18)
        if pathClearance < 38 then
            score = score - (460 - pathClearance * 6)
        elseif awayDot < -0.15 and pathClearance < 58 then
            score = score - 220
        end
        return score, endKDist, pathClearance
    end

    vdESPState.microTransitTo = function(myChar, myHrp, targetPos, checkFn, setCollisionFalse, verifyTol, steerFn)
        if not myChar or not myHrp or not myHrp.Parent then return false, targetPos end
        local RS = game:GetService("RunService")

        local function exitTransit(ok, finalPos)
            vdESPState.transitMonitoringAnchor = false
            return ok, finalPos or targetPos
        end

        local function isServerAnchored()
            if not myHrp or not myHrp.Parent or not myChar or not myChar.Parent then return false end
            return myHrp.Anchored or (myChar:GetAttribute("AC_ServerAnchor") ~= nil)
        end

        local function pruneBurstTimestamps(now)
            if type(vdESPState.bigJumpTimestamps) ~= "table" then
                vdESPState.bigJumpTimestamps = {}
                return 0
            end
            local kept = {}
            for _, ts in ipairs(vdESPState.bigJumpTimestamps) do
                if (now - ts) < 55.0 then
                    table.insert(kept, ts)
                end
            end
            vdESPState.bigJumpTimestamps = kept
            return #kept
        end

        local function prepTransit()
            vdESPState.setMovementBypass(myChar, true)
            if myHrp.Anchored then
                vdESPState.lastServerAnchorTick = tick()
                myHrp.Anchored = false
            end
            if myChar:GetAttribute("AC_ServerAnchor") ~= nil then
                vdESPState.lastACAnchorTick = tick()
                vdESPState.lastServerAnchorTick = tick()
            end
            pcall(function()
                if myChar:GetAttribute("Rooted") == true then myChar:SetAttribute("Rooted", false) end
                if myChar:GetAttribute("Immobile") == true then myChar:SetAttribute("Immobile", false) end
                if myChar:GetAttribute("AC_ServerAnchor") ~= nil then myChar:SetAttribute("AC_ServerAnchor", nil) end
                if myChar:GetAttribute("isRepairing") == true then myChar:SetAttribute("isRepairing", false) end
                if CollectionService then
                    CollectionService:RemoveTag(myHrp, "doing action")
                    CollectionService:RemoveTag(myChar, "doing action")
                end
            end)
            local hum = myChar:FindFirstChildOfClass("Humanoid")
            if hum then
                if hum.PlatformStand then hum.PlatformStand = false end
                if hum.Sit then hum.Sit = false end
            end
            if setCollisionFalse then
                for _, part in ipairs(myChar:GetDescendants()) do
                    if part:IsA("BasePart") and part.CanCollide then
                        part.CanCollide = false
                    end
                end
            end
        end

        local tol = verifyTol or 6.5
        local curPos = myHrp.Position
        local totalDist = (targetPos - curPos).Magnitude

        -- Tier 1: Short distance (<= 22 studs) - instant 1-frame snap, 0 burst tokens spent
        if totalDist <= 22.0 then
            local shortStart = tick()
            prepTransit()
            vdESPState.transitMonitoringAnchor = true
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.CFrame = CFrame.new(targetPos)
            for _ = 1, 2 do
                RS.Heartbeat:Wait()
                if checkFn and not checkFn() then return exitTransit(false) end
                if not myHrp or not myHrp.Parent then return exitTransit(false) end
                if isServerAnchored() or (vdESPState.lastACAnchorTick or 0) >= shortStart then
                    vdESPState.lastServerAnchorTick = tick()
                    return exitTransit(false)
                end
            end
            if (myHrp.Position - targetPos).Magnitude <= math.max(tol, 10.0) then
                if (myHrp.Position - targetPos).Magnitude > tol then
                    myHrp.CFrame = CFrame.new(targetPos)
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                end
                return exitTransit((myHrp.Position - targetPos).Magnitude <= tol)
            end
            vdESPState.lastServerAnchorTick = tick()
            return exitTransit(false)
        end

        -- Tier 2: Burst budget available (< 2 big jumps in 55s & no recent AC anchor) -> instant <1ms jump + server sync check
        local now = tick()
        local activeBursts = pruneBurstTimestamps(now)
        local sinceAnchor = now - math.max(vdESPState.lastServerAnchorTick or 0, vdESPState.lastACAnchorTick or 0)
        if activeBursts < 2 and sinceAnchor > 12.0 then
            table.insert(vdESPState.bigJumpTimestamps, now)
            local jumpStartedAt = tick()
            prepTransit()
            vdESPState.transitMonitoringAnchor = true
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.CFrame = CFrame.new(targetPos)

            local serverAccepted = true
            for _ = 1, 3 do
                RS.Heartbeat:Wait()
                if checkFn and not checkFn() then return exitTransit(false) end
                if not myHrp or not myHrp.Parent then return exitTransit(false) end
                if isServerAnchored() or (vdESPState.lastACAnchorTick or 0) >= jumpStartedAt then
                    vdESPState.lastServerAnchorTick = tick()
                    serverAccepted = false
                    break
                end
                if (myHrp.Position - targetPos).Magnitude > math.max(tol, 12.0) then
                    vdESPState.lastServerAnchorTick = tick()
                    serverAccepted = false
                    break
                end
            end

            if serverAccepted and (myHrp.Position - targetPos).Magnitude <= math.max(tol, 8.0) then
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                return exitTransit(true)
            end
            -- Server rejected burst jump: wait calmly at real server position; abort if server persists in anchoring HRP
            task.wait(0.32)
            if checkFn and not checkFn() then return exitTransit(false) end
            if not myHrp or not myHrp.Parent then return exitTransit(false) end
            if isServerAnchored() then
                vdESPState.lastServerAnchorTick = tick()
                return exitTransit(false)
            end
        end

        -- Tier 3: Server-synced discrete 17-stud underground hops (0.24s) with strict subCeilingY & real-time Killer steering
        curPos = myHrp.Position
        local subDepth = math.clamp(math.max(7.0, 6.4), 6.4, 8.8)
        local initFloorY = (setCollisionFalse and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(curPos.X, curPos.Y + 6.0, curPos.Z, nil) or nil
        local subStartY = initFloorY and math.min(curPos.Y, initFloorY - subDepth) or math.min(curPos.Y, targetPos.Y)
        local subCeilingY = setCollisionFalse and (math.max(subStartY, targetPos.Y) + 0.35) or math.huge
        local totalHorizDist = math.max(Vector3.new(targetPos.X - curPos.X, 0, targetPos.Z - curPos.Z).Magnitude, 1.0)

        local startTime = tick()
        local rollbackHits = 0
        local lockHits = 0
        local lastRejectedDir = nil
        local rejectExpireAt = 0

        while (tick() - startTime) < 8.0 do
            if checkFn and not checkFn() then return exitTransit(false) end
            if not myHrp or not myHrp.Parent then return exitTransit(false) end

            if lastRejectedDir and tick() >= rejectExpireAt then
                lastRejectedDir = nil
            end

            curPos = myHrp.Position
            local liveKPos = nil
            if steerFn then
                local okSteer, kP, newTgt = pcall(steerFn, curPos, targetPos)
                if okSteer then
                    liveKPos = kP
                    if typeof(newTgt) == "Vector3" then
                        targetPos = newTgt
                        subCeilingY = setCollisionFalse and (math.max(subStartY, targetPos.Y) + 0.35) or math.huge
                    end
                end
            end

            local remVec = targetPos - curPos
            local remDist = remVec.Magnitude
            local flatVec = Vector3.new(remVec.X, 0, remVec.Z)
            local targetKillerClear = (not liveKPos) or (Vector3.new(targetPos.X - liveKPos.X, 0, targetPos.Z - liveKPos.Z).Magnitude >= 24.0)

            if ((remDist <= 17.5) or (flatVec.Magnitude <= 14.0 and math.abs(remVec.Y) <= 10.0)) and targetKillerClear then
                local finalStart = tick()
                prepTransit()
                vdESPState.transitMonitoringAnchor = true
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                myHrp.CFrame = CFrame.new(targetPos)
                for _ = 1, 2 do
                    RS.Heartbeat:Wait()
                    if checkFn and not checkFn() then return exitTransit(false) end
                    if not myHrp or not myHrp.Parent then return exitTransit(false) end
                    if isServerAnchored() or (vdESPState.lastACAnchorTick or 0) >= finalStart then
                        vdESPState.lastServerAnchorTick = tick()
                        return exitTransit(false)
                    end
                end
                return exitTransit((myHrp.Position - targetPos).Magnitude <= math.max(tol, 8.0))
            end

            local hopLen = (rollbackHits > 0) and 11.5 or 17.0
            local hopXZ
            local hopY = targetPos.Y
            local chosenDir = nil

            if flatVec.Magnitude >= 0.2 then
                local fwdDir = flatVec.Unit
                local kFlatVec = liveKPos and Vector3.new(liveKPos.X - curPos.X, 0, liveKPos.Z - curPos.Z) or nil
                local kFlatDist = kFlatVec and kFlatVec.Magnitude or math.huge
                local fwdTowardK = kFlatVec and kFlatDist >= 0.1 and (fwdDir:Dot(kFlatVec.Unit) > 0.38)

                local straightStep = math.min(hopLen, flatVec.Magnitude)
                local straightXZ = Vector3.new(curPos.X + fwdDir.X * straightStep, 0, curPos.Z + fwdDir.Z * straightStep)
                local probeYHint = setCollisionFalse and math.min(curPos.Y + 5.5, subCeilingY + 5.0) or (curPos.Y + 8.0)
                local straightFloorY = (setCollisionFalse and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(straightXZ.X, probeYHint, straightXZ.Z, nil) or nil

                local needSteer = (liveKPos ~= nil and (kFlatDist < 72 or (fwdTowardK and kFlatDist < 110)))
                    or (lastRejectedDir ~= nil)
                    or (setCollisionFalse and straightFloorY == nil)

                local chosenFloorY = straightFloorY
                if not needSteer then
                    chosenDir = fwdDir
                    hopXZ = straightXZ
                else
                    local angleList = (kFlatDist < 58 or lastRejectedDir ~= nil or straightFloorY == nil)
                        and { 0, 38, -38, 72, -72, 112, -112, 180 }
                        or { 0, 38, -38, 72, -72 }

                    local bestCandScore = -math.huge
                    local bestCandXZ, bestCandFY, bestCandDir = straightXZ, straightFloorY, fwdDir

                    for _, deg in ipairs(angleList) do
                        local rad = math.rad(deg)
                        local cCos, cSin = math.cos(rad), math.sin(rad)
                        local candDir = Vector3.new(fwdDir.X * cCos - fwdDir.Z * cSin, 0, fwdDir.X * cSin + fwdDir.Z * cCos).Unit
                        local candStep = (deg == 0) and straightStep or hopLen
                        local candX = curPos.X + candDir.X * candStep
                        local candZ = curPos.Z + candDir.Z * candStep
                        local candFY = straightFloorY
                        if deg ~= 0 and setCollisionFalse and vdESPState.findFloorYBelow then
                            candFY = vdESPState.findFloorYBelow(candX, probeYHint, candZ, nil)
                            if not candFY then
                                candFY = vdESPState.findFloorYBelow(candX, math.max(probeYHint, subCeilingY + 9.0), candZ, nil)
                            end
                        end

                        local candScore = candDir:Dot(fwdDir) * 38
                        if setCollisionFalse and not candFY then
                            candScore = candScore - 360
                        end
                        if liveKPos then
                            local candKDist = Vector3.new(candX - liveKPos.X, 0, candZ - liveKPos.Z).Magnitude
                            local midKDist = Vector3.new((curPos.X + candX) * 0.5 - liveKPos.X, 0, (curPos.Z + candZ) * 0.5 - liveKPos.Z).Magnitude
                            candScore = candScore + math.min(candKDist, 105) * 1.50
                            if candKDist < 28 or midKDist < 24 then
                                candScore = candScore - 580
                            elseif kFlatDist < 65 and candKDist < kFlatDist then
                                candScore = candScore - 260
                            end
                        end
                        if lastRejectedDir then
                            local rDot = candDir:Dot(lastRejectedDir)
                            if rDot > 0.35 then
                                candScore = candScore - (280 * rDot)
                            end
                        end

                        if candScore > bestCandScore then
                            bestCandScore = candScore
                            bestCandXZ = Vector3.new(candX, 0, candZ)
                            bestCandFY = candFY
                            bestCandDir = candDir
                        end
                    end

                    chosenDir = bestCandDir
                    hopXZ = bestCandXZ
                    chosenFloorY = bestCandFY
                end

                if setCollisionFalse then
                    local remHoriz = Vector3.new(targetPos.X - hopXZ.X, 0, targetPos.Z - hopXZ.Z).Magnitude
                    local progFrac = math.clamp(1.0 - (remHoriz / totalHorizDist), 0.0, 1.0)
                    local tunnelY = subStartY + (targetPos.Y - subStartY) * progFrac
                    hopY = math.min(tunnelY, subCeilingY)
                    -- Dip lower if terrain/floor descends below tunnelY; never fly up over tall walls or roofs
                    if chosenFloorY and (chosenFloorY - subDepth) < hopY and (hopY - (chosenFloorY - subDepth)) <= 8.0 then
                        hopY = math.max(hopY - 6.0, chosenFloorY - subDepth)
                    end
                else
                    local frac = math.clamp(hopLen / math.max(remDist, 1), 0, 1)
                    hopY = curPos.Y + (targetPos.Y - curPos.Y) * frac
                end
            else
                local stepVec = curPos + (remVec.Unit * math.min(hopLen, remDist))
                hopXZ = Vector3.new(stepVec.X, 0, stepVec.Z)
                local frac = math.clamp(hopLen / math.max(remDist, 1), 0, 1)
                hopY = curPos.Y + (targetPos.Y - curPos.Y) * frac
                if setCollisionFalse and hopY > subCeilingY then
                    hopY = subCeilingY
                end
            end

            local nextPos = Vector3.new(hopXZ.X, hopY, hopXZ.Z)
            local hopStart = tick()
            prepTransit()
            vdESPState.transitMonitoringAnchor = true
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.CFrame = CFrame.new(nextPos)

            local settleTime = (rollbackHits > 0) and 0.30 or 0.24
            local settleEnd = tick() + settleTime
            local hopRejected = false
            local serverAnchored = false
            while tick() < settleEnd do
                RS.Heartbeat:Wait()
                if checkFn and not checkFn() then return exitTransit(false) end
                if not myHrp or not myHrp.Parent then return exitTransit(false) end

                local actualPos = myHrp.Position
                if isServerAnchored() or (vdESPState.lastACAnchorTick or 0) >= hopStart then
                    vdESPState.lastServerAnchorTick = tick()
                    lockHits = lockHits + 1
                    hopRejected = true
                    serverAnchored = true
                    break
                end

                local horizErr = Vector3.new(actualPos.X - nextPos.X, 0, actualPos.Z - nextPos.Z).Magnitude
                if horizErr > 10.5 then
                    vdESPState.lastServerAnchorTick = tick()
                    rollbackHits = rollbackHits + 1
                    hopRejected = true
                    break
                end

                -- Tight Y hold (0.14 studs) stops sawtooth falling bounce while leaving server X/Z sync completely untouched
                if setCollisionFalse and math.abs(actualPos.Y - nextPos.Y) > 0.14 then
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                    myHrp.CFrame = CFrame.new(actualPos.X, nextPos.Y, actualPos.Z)
                end
            end

            if hopRejected then
                lastRejectedDir = chosenDir
                rejectExpireAt = tick() + 0.55
                if serverAnchored or lockHits >= 2 or rollbackHits >= 4 then
                    return exitTransit(false)
                end
                task.wait(0.24)
            end
        end

        return exitTransit((myHrp.Position - targetPos).Magnitude <= tol)
    end

    vdESPState.findFurthestSafeGround = function(myChar, myPos, kPos)
        local rp = RaycastParams.new()
        rp.FilterType = Enum.RaycastFilterType.Exclude
        rp.FilterDescendantsInstances = buildExcludeList(nil)
        rp.IgnoreWater = true

        local anchors = {}
        local minY, maxY = math.huge, -math.huge
        local function pushAnchor(pos)
            table.insert(anchors, pos)
            if pos.Y < minY then minY = pos.Y end
            if pos.Y > maxY then maxY = pos.Y end
        end

        pcall(function()
            for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:FindFirstAncestor("Lobby") then
                    pushAnchor(pt.Position)
                end
            end
            for _, pt in ipairs(CollectionService:GetTagged("UnhookPoint")) do
                if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:FindFirstAncestor("Lobby") then
                    pushAnchor(pt.Position)
                end
            end
            local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
            if map then
                for _, folderName in ipairs({ "Generators", "new Generators", "generators", "Hooks", "Exits", "ExitGates", "Gates" }) do
                    local f = map:FindFirstChild(folderName)
                    if f then
                        for _, child in ipairs(f:GetChildren()) do
                            local p = child:IsA("BasePart") and child or (child:IsA("Model") and (child.PrimaryPart or child:FindFirstChildWhichIsA("BasePart")))
                            if p then pushAnchor(p.Position) end
                        end
                    end
                end
            end
        end)

        if minY == math.huge then
            minY = myPos.Y - 35
            maxY = myPos.Y + 35
        end

        local function tryFloor(x, yHint, z)
            local hit = workspace:Raycast(Vector3.new(x, yHint + 28, z), Vector3.new(0, -85, 0), rp)
            if not hit or not hit.Instance then return nil end
            if not hit.Instance.CanCollide or hit.Instance:FindFirstAncestor("Lobby") then return nil end
            if hit.Normal.Y < 0.65 then return nil end
            if hit.Position.Y < (minY - 18) or hit.Position.Y > (maxY + 38) then return nil end
            local upHit = workspace:Raycast(hit.Position + Vector3.new(0, 1.5, 0), Vector3.new(0, 4.2, 0), rp)
            if upHit and upHit.Instance and upHit.Instance.CanCollide then return nil end
            return hit.Position + Vector3.new(0, 3.0, 0)
        end

        local bestPos, bestKDist, bestScore = nil, -1, -math.huge
        for i = 1, math.min(#anchors, 36) do
            local a = anchors[i]
            local gp = tryFloor(a.X + 3.0, a.Y, a.Z + 3.0)
            if gp then
                local sc, kd = vdESPState.scoreEscapeRoute(myPos, gp, kPos, 100)
                if sc > bestScore then
                    bestScore = sc
                    bestKDist = kd
                    bestPos = gp
                end
            end
        end

        local flatAway = Vector3.new(myPos.X - kPos.X, 0, myPos.Z - kPos.Z)
        flatAway = (flatAway.Magnitude >= 0.1) and flatAway.Unit or Vector3.new(1, 0, 0)
        local baseAngle = math.atan2(flatAway.Z, flatAway.X)
        for _, rad in ipairs({ 120, 180, 240, 290 }) do
            for _, angOff in ipairs({ 0, 0.55, -0.55, 1.15, -1.15, 2.0, -2.0 }) do
                local ang = baseAngle + angOff
                local gp = tryFloor(kPos.X + math.cos(ang) * rad, myPos.Y, kPos.Z + math.sin(ang) * rad)
                if gp then
                    local sc, kd = vdESPState.scoreEscapeRoute(myPos, gp, kPos, 100)
                    if sc > bestScore then
                        bestScore = sc
                        bestKDist = kd
                        bestPos = gp
                    end
                end
            end
        end

        return bestPos, bestKDist
    end
end)

-- Connect local player respawn
player.CharacterAdded:Connect(function(newChar)
    task.wait(0.4)
    onMatchOrCharacterReset()
end)

-- Connect other players' character respawns and team changes (cleans only that specific player's tracking)
local function setupPlayerListeners(plr)
    if not plr or plr == player then return end
    plr.CharacterAdded:Connect(function(newChar)
        task.wait(0.3)
        if trackedSurvivors then
            for c, data in pairs(trackedSurvivors) do
                if c == newChar or (plr and Players:GetPlayerFromCharacter(c) == plr) then
                    if data.hl then pcall(function() data.hl:Destroy() end) end
                    if data.bb then pcall(function() data.bb:Destroy() end) end
                    trackedSurvivors[c] = nil
                end
            end
        end
    end)
end

for _, plr in ipairs(Players:GetPlayers()) do
    setupPlayerListeners(plr)
end
Players.PlayerAdded:Connect(setupPlayerListeners)

-- ============================================================
-- 1. KILLER ESP (CROSS-MATCH PERSISTENT & REAL-TIME STATUS)
-- ============================================================
local killerESPEnabled = false
local killerESPHighlight = nil
local killerESPBillboard = nil
local lastTrackedKiller = nil

cleanKillerESP = function(forceWorkspaceSweep)
    if killerESPHighlight then
        pcall(function() killerESPHighlight:Destroy() end)
        killerESPHighlight = nil
    end
    if killerESPBillboard then
        pcall(function() killerESPBillboard:Destroy() end)
        killerESPBillboard = nil
    end
    lastTrackedKiller = nil
    if forceWorkspaceSweep then
        pcall(function()
            for _, obj in ipairs(workspace:GetDescendants()) do
                if obj.Name == "KillerESPHighlight" or obj.Name == "KillerESPBillboard" then
                    pcall(function() obj:Destroy() end)
                end
            end
        end)
    end
end

vdESPState.killerToggle = V_ESPSection:Toggle({
    Title = "Killer ESP",
    Description = "Highlights the Killer with real-time status & distance (Persists seamlessly across matches)",
    Default = false,
    Callback = function(v)
        killerESPEnabled = v
        if not v then
            cleanKillerESP(true)
            return
        end
    end
})

-- Permanent Autonomous Background Supervisor (Zero idle workspace scans; automatically re-attaches across matches)
task.spawn(function()
    local wasCleaned = true
    while scriptRunning do
        local killerEspBlocked = vdESPState and ((vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()))
        if killerESPEnabled and not killerEspBlocked then
            local ok = pcall(function()
                local myChar = player.Character
                local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                local isLocalKiller = isPlayerKiller and isPlayerKiller()

                -- If local player is Killer, Killer ESP is not needed
                if isLocalKiller then
                    if not wasCleaned then
                        cleanKillerESP(false)
                        wasCleaned = true
                    end
                    return
                end

                local killer = getKiller()
                if killer and killer.Parent and killer:IsDescendantOf(workspace) and killer:FindFirstChild("HumanoidRootPart") and myHrp then
                    wasCleaned = false
                    local kHrp = killer.HumanoidRootPart
                    local dist = (myHrp.Position - kHrp.Position).Magnitude

                    -- Strip any stray Survivor ESP that may have attached to killer
                    local sHl = killer:FindFirstChild("SurvivorESPHighlight")
                    if sHl then pcall(function() sHl:Destroy() end) end
                    local sBb = kHrp:FindFirstChild("SurvivorESPBillboard")
                    if sBb then pcall(function() sBb:Destroy() end) end

                    -- Rebind if killer instance changed (new match / new killer)
                    if lastTrackedKiller ~= killer then
                        cleanKillerESP(false)
                        lastTrackedKiller = killer
                    end

                    -- Highlight
                    if not killerESPHighlight or killerESPHighlight.Parent ~= killer then
                        pcall(function() if killerESPHighlight then killerESPHighlight:Destroy() end end)
                        killerESPHighlight = Instance.new("Highlight")
                        killerESPHighlight.Name = "KillerESPHighlight"
                        killerESPHighlight.FillColor = Color3.fromRGB(255, 30, 30)
                        killerESPHighlight.OutlineColor = Color3.fromRGB(255, 255, 255)
                        killerESPHighlight.FillTransparency = 0.4
                        killerESPHighlight.OutlineTransparency = 0.1
                        killerESPHighlight.Parent = killer
                    end

                    -- Billboard
                    if not killerESPBillboard or killerESPBillboard.Parent ~= kHrp then
                        pcall(function() if killerESPBillboard then killerESPBillboard:Destroy() end end)
                        killerESPBillboard = Instance.new("BillboardGui")
                        killerESPBillboard.Name = "KillerESPBillboard"
                        killerESPBillboard.Adornee = kHrp
                        killerESPBillboard.Size = UDim2.fromOffset(190, 52)
                        killerESPBillboard.StudsOffset = Vector3.new(0, 3.8, 0)
                        killerESPBillboard.AlwaysOnTop = true

                        local label = Instance.new("TextLabel")
                        label.Name = "Label"
                        label.Size = UDim2.fromScale(1, 1)
                        label.BackgroundTransparency = 1
                        label.TextColor3 = Color3.fromRGB(255, 60, 60)
                        label.TextStrokeTransparency = 0.2
                        label.TextStrokeColor3 = Color3.fromRGB(0, 0, 0)
                        label.Font = Enum.Font.GothamBold
                        label.TextScaled = true
                        label.Parent = killerESPBillboard

                        killerESPBillboard.Parent = kHrp
                    end

                    if killerESPBillboard and killerESPBillboard:FindFirstChild("Label") then
                        local status = "STALKING"
                        local statusColor = Color3.fromRGB(255, 60, 60)

                        if killer:GetAttribute("isStunned") == true or isKillerStunnedOrLocked(killer) then
                            status = "STUNNED"
                            statusColor = Color3.fromRGB(255, 220, 0)
                        elseif isKillerCarrying and isKillerCarrying(killer) then
                            status = "CARRYING SURVIVOR"
                            statusColor = Color3.fromRGB(255, 140, 0)
                        elseif killer:GetAttribute("isAttacking") == true then
                            status = "ATTACKING"
                            statusColor = Color3.fromRGB(255, 0, 0)
                        elseif killer:GetAttribute("isLunging") == true then
                            status = "LUNGING"
                            statusColor = Color3.fromRGB(255, 0, 0)
                        elseif killer:GetAttribute("Frenzy") == true then
                            status = "FRENZY"
                            statusColor = Color3.fromRGB(255, 50, 150)
                        elseif killer:GetAttribute("Hidden") == true then
                            status = "STEALTH"
                            statusColor = Color3.fromRGB(150, 50, 255)
                        end

                        killerESPBillboard.Label.Text = string.format("👹 KILLER [%s]\n%.0f studs", status, dist)
                        killerESPBillboard.Label.TextColor3 = statusColor
                        if killerESPHighlight then
                            killerESPHighlight.FillColor = statusColor
                        end
                    end
                else
                    if not wasCleaned then
                        cleanKillerESP(false)
                        wasCleaned = true
                    end
                end
            end)
            task.wait(0.25)
        else
            if not wasCleaned then
                cleanKillerESP(false)
                wasCleaned = true
            end
            task.wait(0.45)
        end
    end
end)
-- ============================================================
-- 2. GENERATOR ESP
-- ============================================================
local genESPEnabled = false
local genESPObjects = {}

cleanGenESP = function()
    for _, item in ipairs(genESPObjects) do
        pcall(function() item:Destroy() end)
    end
    genESPObjects = {}
end

local function isGeneratorModel(model)
    if not model or not model:IsA("Model") or not model:IsDescendantOf(workspace) then return false end
    if model:FindFirstAncestor("Lobby") then return false end
    if model.Name:lower():find("gen") or model:FindFirstChild("GeneratorBody") or model:FindFirstChild("RepairPoint") or model:FindFirstChildWhichIsA("ProximityPrompt", true) then
        return true
    end
    return false
end

vdESPState.genToggle = V_ESPSection:Toggle({
    Title = "Generator ESP",
    Description = "Highlights Generators with live progress & completion status",
    Default = false,
    Callback = function(v)
        genESPEnabled = v
        if not v then
            cleanGenESP()
            return
        end

        task.spawn(function()
            -- v1.50: the worker is bound to the script lifetime. Without this the old
            -- worker survived the script shutdown (it only stopped when the user
            -- toggled the switch OFF), so every script load left another worker
            -- running and every generator got TWO highlight/billboard pairs.
            while genESPEnabled and scriptRunning do
                cleanGenESP()
                if vdESPState and ((vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro())) then
                    task.wait(0.8)
                else
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")

                    local candidateGens = {}
                    local processedModels = {}
                    local function addGenCandidate(m)
                        if m and isGeneratorModel(m) and not processedModels[m] then
                            processedModels[m] = true
                            table.insert(candidateGens, m)
                        end
                    end

                    local mapFolder = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
                    if mapFolder then
                        for _, folderName in ipairs({ "Generators", "new Generators" }) do
                            local gensFolder = mapFolder:FindFirstChild(folderName)
                            if gensFolder then
                                for _, g in ipairs(gensFolder:GetChildren()) do
                                    addGenCandidate(g)
                                end
                            end
                        end
                    end
                    if #candidateGens == 0 and CollectionService then
                        pcall(function()
                            for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                                if pt and pt.Parent then
                                    addGenCandidate(pt:FindFirstAncestorOfClass("Model") or pt.Parent)
                                end
                            end
                        end)
                    end
                    if #candidateGens == 0 then
                        local nowGenTick = tick()
                        if (nowGenTick - (vdESPState.genEspFallbackTick or 0)) >= 5.0 then
                            vdESPState.genEspFallbackTick = nowGenTick
                            for _, obj in ipairs(workspace:GetDescendants()) do
                                if not genESPEnabled then break end
                                addGenCandidate(obj)
                            end
                        end
                    else
                        vdESPState.genEspFallbackTick = 0
                    end

                    for _, obj in ipairs(candidateGens) do
                        if not genESPEnabled then break end
                        local primary = obj.PrimaryPart or obj:FindFirstChild("GeneratorBody") or obj:FindFirstChildWhichIsA("BasePart")
                        if primary and myHrp then
                            local dist = (myHrp.Position - primary.Position).Magnitude

                            -- Determine progress and completed status
                            local isCompleted = false
                            local progress = 0

                            local rawProg = obj:GetAttribute("RepairProgress") or obj:GetAttribute("Progress")
                            if rawProg and tonumber(rawProg) then
                                progress = tonumber(rawProg)
                                if progress >= 99.5 then isCompleted = true end
                            end

                            if CollectionService:HasTag(obj, "Blocked") or CollectionService:HasTag(obj, "Repaired") or CollectionService:HasTag(obj, "Completed") or obj:GetAttribute("Completed") == true or obj:GetAttribute("Repaired") == true then
                                isCompleted = true
                            end

                            local isEXTarget = ghostRepairEXEnabled and currentGhostEXModel and (obj == currentGhostEXModel)
                            local hlColor = isEXTarget and Color3.fromRGB(170, 0, 255)
                                or (isCompleted and Color3.fromRGB(50, 255, 80) or Color3.fromRGB(0, 210, 255))
                            local statusText = isEXTarget and string.format("⚡ GENERATOR [%.0f%% EX TARGET]", progress)
                                or (isCompleted and "⚡ GENERATOR [FIXED 100%]" or string.format("⚡ GENERATOR [%.0f%%]", progress))

                            local hl = Instance.new("Highlight")
                            hl.Name = "GenESPHighlight"
                            hl.FillColor = hlColor
                            hl.OutlineColor = Color3.fromRGB(255, 255, 255)
                            hl.FillTransparency = 0.5
                            hl.OutlineTransparency = 0.2
                            hl.Parent = obj
                            table.insert(genESPObjects, hl)

                            local bb = Instance.new("BillboardGui")
                            bb.Name = "GenESPBillboard"
                            bb.Adornee = primary
                            bb.Size = UDim2.fromOffset(150, 42)
                            bb.StudsOffset = Vector3.new(0, 3.2, 0)
                            bb.AlwaysOnTop = true

                            local lbl = Instance.new("TextLabel")
                            lbl.Size = UDim2.fromScale(1, 1)
                            lbl.BackgroundTransparency = 1
                            lbl.TextColor3 = hlColor
                            lbl.TextStrokeTransparency = 0.2
                            lbl.TextStrokeColor3 = Color3.fromRGB(0, 0, 0)
                            lbl.Font = Enum.Font.GothamBold
                            lbl.TextScaled = true
                            lbl.Text = string.format("%s\n%.0f studs", statusText, dist)
                            lbl.Parent = bb

                            bb.Parent = primary
                            table.insert(genESPObjects, bb)
                        end
                    end
                    task.wait(2)
                end
            end
            cleanGenESP()
        end)
    end
})

-- ============================================================
-- SURVIVOR DETECTOR (ESP) (CROSS-MATCH PERSISTENT & FULL STATUS)
-- ============================================================
local survivorESPEnabled = false
local survivorESPObjects = {}

cleanSurvivorESP = function(forceWorkspaceSweep)
    for _, item in ipairs(survivorESPObjects) do
        pcall(function() item:Destroy() end)
    end
    survivorESPObjects = {}
    if trackedSurvivors then
        for c, data in pairs(trackedSurvivors) do
            if data then
                if data.hl then pcall(function() data.hl:Destroy() end) data.hl = nil end
                if data.bb then pcall(function() data.bb:Destroy() end) data.bb = nil end
            end
        end
    end
    if forceWorkspaceSweep then
        pcall(function()
            for _, obj in ipairs(workspace:GetDescendants()) do
                if obj.Name == "SurvivorESPHighlight" or obj.Name == "SurvivorESPBillboard" then
                    pcall(function() obj:Destroy() end)
                end
            end
        end)
    end
end

vdESPState.survivorToggle = V_ESPSection:Toggle({
    Title = "Survivor Detector (ESP)",
    Description = "Highlights all Survivors with health, knocked/hooked state & distance (Persists across matches)",
    Default = false,
    Callback = function(v)
        survivorESPEnabled = v
        if not v then
            cleanSurvivorESP(true)
            return
        end
    end
})

-- Permanent Autonomous Background Supervisor (Lightweight in Lobby; tracks active survivors during matches)
task.spawn(function()
    local lobbyCleaned = false
    while scriptRunning do
        local inLobby = vdESPState and ((vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()))
        if inLobby then
            if not lobbyCleaned then
                cleanSurvivorESP(false)
                trackedSurvivors = {}
                lobbyCleaned = true
            end
            task.wait(0.70)
        else
            lobbyCleaned = false
            pcall(function()
                local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            local isKiller = isPlayerKiller and isPlayerKiller()
            local killerChar = isKiller and myChar or (getKiller and getKiller())

            -- Force-clean any stray survivor ESP objects attached to the Killer
            if killerChar then
                local badHl = killerChar:FindFirstChild("SurvivorESPHighlight")
                if badHl then pcall(function() badHl:Destroy() end) end
                local badBb = killerChar:FindFirstChild("SurvivorESPBillboard", true)
                if badBb then pcall(function() badBb:Destroy() end) end
                if trackedSurvivors[killerChar] then
                    pcall(function() if trackedSurvivors[killerChar].hl then trackedSurvivors[killerChar].hl:Destroy() end end)
                    pcall(function() if trackedSurvivors[killerChar].bb then trackedSurvivors[killerChar].bb:Destroy() end end)
                    trackedSurvivors[killerChar] = nil
                end
            end

            local currentSurvivors = {}
            for _, plr in ipairs(Players:GetPlayers()) do
                if plr ~= player and plr.Character and plr.Character ~= myChar and plr.Character ~= killerChar then
                    if isKiller then
                        local valid, hum, hrp = isValidCharacter(plr.Character)
                        if valid and not isEntityInLobbyOrSpectating(plr.Character, plr) then
                            table.insert(currentSurvivors, { char = plr.Character, name = plr.DisplayName or plr.Name, plr = plr })
                        end
                    else
                        if isCharacterSurvivor(plr.Character, plr) and not isCharacterKiller(plr.Character, plr) then
                            table.insert(currentSurvivors, { char = plr.Character, name = plr.DisplayName or plr.Name, plr = plr })
                        end
                    end
                end
            end

            -- Also search potential survivor containers in workspace for bots / NPCs
            local searchContainers = { workspace }
            for _, fName in ipairs({ "Bots", "NPCs", "Survivors", "Players", "Characters", "Match", "Entities", "Map" }) do
                local folder = workspace:FindFirstChild(fName)
                if folder and (folder:IsA("Folder") or folder:IsA("Model")) then
                    table.insert(searchContainers, folder)
                end
            end

            for _, container in ipairs(searchContainers) do
                for _, obj in ipairs(container:GetChildren()) do
                    if obj:IsA("Model") and obj ~= myChar and obj ~= killerChar and not Players:GetPlayerFromCharacter(obj) then
                        local valid, hum, hrp = isValidCharacter(obj)
                        if valid then
                            local isSurv = isKiller and not isEntityInLobbyOrSpectating(obj) or (isCharacterSurvivor(obj) and not isCharacterKiller(obj))
                            if isSurv then
                                local alreadyAdded = false
                                for _, c in ipairs(currentSurvivors) do
                                    if c.char == obj then alreadyAdded = true break end
                                end
                                if not alreadyAdded then
                                    table.insert(currentSurvivors, { char = obj, name = obj.Name, plr = nil })
                                end
                            end
                        end
                    end
                end
            end

            -- Also search CollectionService tagged survivors / bots
            if CollectionService then
                for _, tag in ipairs({ "Survivor", "Survivors", "Bot", "NPC", "SurvivorBot", "CarryTestDummy" }) do
                    for _, obj in ipairs(CollectionService:GetTagged(tag)) do
                        if obj:IsA("Model") and obj ~= myChar and obj ~= killerChar and not Players:GetPlayerFromCharacter(obj) then
                            local valid, hum, hrp = isValidCharacter(obj)
                            if valid and not isEntityInLobbyOrSpectating(obj) then
                                local alreadyAdded = false
                                for _, c in ipairs(currentSurvivors) do
                                    if c.char == obj then alreadyAdded = true break end
                                end
                                if not alreadyAdded then
                                    table.insert(currentSurvivors, { char = obj, name = obj.Name, plr = nil })
                                end
                            end
                        end
                    end
                end
            end

            local activeSet = {}
            for _, item in ipairs(currentSurvivors) do
                local c = item.char
                local hum = c:FindFirstChildOfClass("Humanoid")
                local hrp = c:FindFirstChild("HumanoidRootPart")

                if hum and hrp and hum.Health > 0 and c:IsDescendantOf(workspace) and c ~= killerChar then
                    activeSet[c] = true
                    local dist = myHrp and (myHrp.Position - hrp.Position).Magnitude or 0

                    -- Determine detailed status & color
                    local status = "HEALTHY"
                    local fillColor = Color3.fromRGB(50, 255, 50)

                    local isHooked = isCharacterHooked(c)
                    local isKnocked = isCharacterKnocked(c)
                    local isCarried = c:GetAttribute("IsCarrying") == true or c:GetAttribute("isCarried") == true or c:GetAttribute("BeingCarried") == true or c:FindFirstChild("Carried") ~= nil
                    local isRep = c:GetAttribute("isRepairing") == true
                    local isHeal = c:GetAttribute("isHealing") == true
                    local isVault = c:GetAttribute("isVaulting") == true or c:GetAttribute("isSliding") == true
                    local isUnhook = c:GetAttribute("isUnhooking") == true

                    if isHooked then
                        local phase = c:GetAttribute("HookPhase") or c:GetAttribute("HookCount")
                        status = phase and string.format("HOOKED (STAGE %s)", tostring(phase)) or "HOOKED"
                        fillColor = Color3.fromRGB(180, 50, 255)
                    elseif isCarried then
                        status = "BEING CARRIED"
                        fillColor = Color3.fromRGB(255, 120, 0)
                    elseif isKnocked then
                        status = "KNOCKED DOWN"
                        fillColor = Color3.fromRGB(255, 40, 40)
                    elseif isRep then
                        status = "REPAIRING GEN"
                        fillColor = Color3.fromRGB(0, 200, 255)
                    elseif isHeal then
                        status = "HEALING"
                        fillColor = Color3.fromRGB(0, 255, 180)
                    elseif isUnhook then
                        status = "UNHOOKING"
                        fillColor = Color3.fromRGB(255, 200, 0)
                    elseif hum.Health < hum.MaxHealth then
                        status = string.format("INJURED (%.0f HP)", hum.Health)
                        fillColor = Color3.fromRGB(255, 200, 30)
                    else
                        status = string.format("HEALTHY (%.0f HP)", hum.Health)
                        fillColor = Color3.fromRGB(50, 255, 50)
                    end

                    local record = trackedSurvivors[c]
                    if not record then
                        record = { character = c, name = item.name, player = item.plr, status = status, dist = dist }
                        trackedSurvivors[c] = record
                    else
                        record.character = c
                        record.name = item.name
                        record.player = item.plr
                        record.status = status
                        record.dist = dist
                    end

                    -- Handle Visual ESP (only when survivorESPEnabled is true)
                    if survivorESPEnabled then
                        if not record.hl or record.hl.Parent ~= c or not record.bb or record.bb.Parent ~= hrp then
                            if record.hl then pcall(function() record.hl:Destroy() end) end
                            if record.bb then pcall(function() record.bb:Destroy() end) end

                            local hl = Instance.new("Highlight")
                            hl.Name = "SurvivorESPHighlight"
                            hl.FillColor = fillColor
                            hl.OutlineColor = Color3.fromRGB(255, 255, 255)
                            hl.FillTransparency = 0.5
                            hl.OutlineTransparency = 0.2
                            hl.Parent = c

                            local bb = Instance.new("BillboardGui")
                            bb.Name = "SurvivorESPBillboard"
                            bb.Adornee = hrp
                            bb.Size = UDim2.fromOffset(170, 48)
                            bb.StudsOffset = Vector3.new(0, 3.8, 0)
                            bb.AlwaysOnTop = true

                            local lbl = Instance.new("TextLabel")
                            lbl.Name = "Label"
                            lbl.Size = UDim2.fromScale(1, 1)
                            lbl.BackgroundTransparency = 1
                            lbl.TextColor3 = fillColor
                            lbl.TextStrokeTransparency = 0.2
                            lbl.TextStrokeColor3 = Color3.fromRGB(0, 0, 0)
                            lbl.Font = Enum.Font.GothamBold
                            lbl.TextScaled = true
                            lbl.Text = string.format("👤 %s\n[%s] - %.0f studs", item.name, status, dist)
                            lbl.Parent = bb
                            bb.Parent = hrp

                            record.hl = hl
                            record.bb = bb
                            record.lbl = lbl
                        else
                            record.hl.FillColor = fillColor
                            if record.lbl then
                                record.lbl.TextColor3 = fillColor
                                record.lbl.Text = string.format("👤 %s\n[%s] - %.0f studs", item.name, status, dist)
                            end
                        end
                    else
                        -- ESP visuals disabled: destroy visual instances if they exist, but preserve tracking record!
                        if record.hl then pcall(function() record.hl:Destroy() end) record.hl = nil end
                        if record.bb then pcall(function() record.bb:Destroy() end) record.bb = nil end
                    end
                end
            end

            -- Remove dead / despawned / invalid survivors from trackedSurvivors
            for c, data in pairs(trackedSurvivors) do
                if not activeSet[c] then
                    if data.hl then pcall(function() data.hl:Destroy() end) end
                    if data.bb then pcall(function() data.bb:Destroy() end) end
                    trackedSurvivors[c] = nil
                end
            end
        end)
            local needsFastTrack = survivorESPEnabled or autoCatchEnabled or autoCatchEXEnabled
                or autoHookSurvivorEnabled or autoSaveEnabled or (vdESPState and vdESPState.rescueEXEnabled)
            task.wait(needsFastTrack and 0.30 or 0.75)
        end
    end
end)

-- ============================================================
-- 2.5 HOOK PLACE ESP (ALL HOOK LOCATIONS & LIVE STATUS)
-- ============================================================
do
    local hookESPObjects = {}

    local function cleanHookESP(forceWorkspaceSweep)
        for _, item in ipairs(hookESPObjects) do
            pcall(function() item:Destroy() end)
        end
        hookESPObjects = {}
        if forceWorkspaceSweep then
            pcall(function()
                for _, obj in ipairs(workspace:GetDescendants()) do
                    if obj.Name == "HookESPHighlight" or obj.Name == "HookESPBillboard" then
                        pcall(function() obj:Destroy() end)
                    end
                end
            end)
        end
    end
    vdESPState.cleanHookESP = cleanHookESP

    local function collectAllHooksForESP()
        local myChar = player.Character
        local results = {}
        local seenModels = {}

        local function registerHook(hookPart)
            if not hookPart or not hookPart:IsA("BasePart") or not hookPart:IsDescendantOf(workspace) then return end
            if hookPart:FindFirstAncestor("Lobby") then return end
            if myChar and hookPart:IsDescendantOf(myChar) then return end
            if hookPart:FindFirstAncestorOfClass("Tool") or hookPart:FindFirstAncestorOfClass("Backpack") then return end
            -- Skip character-owned accessories/weapons
            for _, plr in ipairs(Players:GetPlayers()) do
                if plr.Character and hookPart:IsDescendantOf(plr.Character) then
                    return
                end
            end

            local hookModel = hookPart:FindFirstAncestorOfClass("Model")
            if hookModel == workspace or (hookModel and hookModel.Name:lower() == "hooks") or (hookModel and hookModel.Name:lower() == "map") then
                hookModel = nil
            end
            local dedupKey = hookModel or hookPart
            if seenModels[dedupKey] then return end
            seenModels[dedupKey] = true

            table.insert(results, {
                part = hookPart,
                model = hookModel or hookPart
            })
        end

        local mapFolder = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        local hooksFolder = mapFolder and (mapFolder:FindFirstChild("Hooks") or mapFolder:FindFirstChild("hooks"))
            or workspace:FindFirstChild("Hooks") or workspace:FindFirstChild("hooks")
        if hooksFolder then
            for _, hookModel in ipairs(hooksFolder:GetChildren()) do
                local hp = hookModel:FindFirstChild("HookPoint") or hookModel:FindFirstChild("HitBox") or (hookModel:IsA("Model") and hookModel.PrimaryPart) or hookModel:FindFirstChildWhichIsA("BasePart")
                if hp then registerHook(hp) end
            end
        end

        if CollectionService then
            pcall(function()
                for _, p in ipairs(CollectionService:GetTagged("HookPoint")) do
                    registerHook(p)
                end
            end)
        end

        if #results == 0 then
            local nowHookTick = tick()
            if (nowHookTick - (vdESPState.hookEspFallbackTick or 0)) >= 5.0 then
                vdESPState.hookEspFallbackTick = nowHookTick
                for _, obj in ipairs(workspace:GetDescendants()) do
                    if obj:IsA("BasePart") and (obj.Name == "HookPoint" or (obj.Name:lower():find("hook") and obj.Name:lower():find("point"))) then
                        registerHook(obj)
                    elseif obj:IsA("Model") and obj.Name:lower():find("hook") and not obj:FindFirstChildOfClass("Humanoid") then
                        local p = obj:FindFirstChild("HookPoint") or obj:FindFirstChild("HitBox") or obj.PrimaryPart or obj:FindFirstChildWhichIsA("BasePart")
                        if p then registerHook(p) end
                    end
                end
            end
        else
            vdESPState.hookEspFallbackTick = 0
        end

        return results
    end

    local function isHookPointOccupiedOrBroken(hookPart, hookModel, myChar)
        local broken = (CollectionService and CollectionService:HasTag(hookPart, "Broken"))
            or hookPart:GetAttribute("Broken") == true or hookPart:GetAttribute("Sabotaged") == true
            or (hookModel and hookModel ~= hookPart and (hookModel:GetAttribute("Broken") == true or hookModel:GetAttribute("Sabotaged") == true or (CollectionService and CollectionService:HasTag(hookModel, "Broken"))))
        if broken then
            return "BROKEN", Color3.fromRGB(160, 160, 160)
        end

        local occupied = (CollectionService and (CollectionService:HasTag(hookPart, "doing action") or CollectionService:HasTag(hookPart, "Occupied")))
            or hookPart:GetAttribute("Occupied") == true or hookPart:GetAttribute("IsHooked") == true
            or (hookModel and hookModel ~= hookPart and (hookModel:GetAttribute("Occupied") == true or hookModel:GetAttribute("IsHooked") == true or (CollectionService and CollectionService:HasTag(hookModel, "Occupied"))))

        if not occupied then
            if trackedSurvivors then
                for sChar, _ in pairs(trackedSurvivors) do
                    if sChar and sChar.Parent and sChar ~= myChar and isCharacterHooked(sChar) then
                        local sHrp = sChar:FindFirstChild("HumanoidRootPart")
                        if sHrp and (sHrp.Position - hookPart.Position).Magnitude <= 5.5 then
                            occupied = true
                            break
                        end
                    end
                end
            end
            if not occupied then
                for _, plr in ipairs(Players:GetPlayers()) do
                    local sChar = plr.Character
                    if sChar and sChar ~= myChar and isCharacterHooked(sChar) then
                        local sHrp = sChar:FindFirstChild("HumanoidRootPart")
                        if sHrp and (sHrp.Position - hookPart.Position).Magnitude <= 5.5 then
                            occupied = true
                            break
                        end
                    end
                end
            end
        end

        if occupied then
            return "OCCUPIED", Color3.fromRGB(255, 70, 180)
        end
        return "READY", Color3.fromRGB(255, 165, 30)
    end

    vdESPState.hookToggle = V_ESPSection:Toggle({
        Title = "Hook Place ESP",
        Description = "Highlights all Hook places on the map with live status & distance",
        Default = false,
        Callback = function(v)
            vdESPState.hookESPEnabled = v
            if not v then
                cleanHookESP(true)
                return
            end

            task.spawn(function()
                while vdESPState.hookESPEnabled and scriptRunning do
                    pcall(function()
                        cleanHookESP(false)
                        if (vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()) then
                            return
                        end
                        local myChar = player.Character
                        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                        if not myHrp then return end

                        for _, entry in ipairs(collectAllHooksForESP()) do
                            if not vdESPState.hookESPEnabled or not scriptRunning then break end
                            local hp = entry.part
                            local hm = entry.model
                            if hp and hp.Parent and hm and hm.Parent then
                                local dist = (myHrp.Position - hp.Position).Magnitude
                                local status, hlColor = isHookPointOccupiedOrBroken(hp, hm, myChar)

                                local hl = Instance.new("Highlight")
                                hl.Name = "HookESPHighlight"
                                hl.FillColor = hlColor
                                hl.OutlineColor = Color3.fromRGB(255, 255, 255)
                                hl.FillTransparency = 0.45
                                hl.OutlineTransparency = 0.15
                                hl.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
                                hl.Adornee = hm
                                hl.Parent = hm
                                table.insert(hookESPObjects, hl)

                                local bb = Instance.new("BillboardGui")
                                bb.Name = "HookESPBillboard"
                                bb.Adornee = hp
                                bb.Size = UDim2.fromOffset(155, 42)
                                bb.StudsOffset = Vector3.new(0, 3.0, 0)
                                bb.AlwaysOnTop = true

                                local lbl = Instance.new("TextLabel")
                                lbl.Size = UDim2.fromScale(1, 1)
                                lbl.BackgroundTransparency = 1
                                lbl.TextColor3 = hlColor
                                lbl.TextStrokeTransparency = 0.2
                                lbl.TextStrokeColor3 = Color3.fromRGB(0, 0, 0)
                                lbl.Font = Enum.Font.GothamBold
                                lbl.TextScaled = true
                                lbl.Text = string.format("🪝 HOOK [%s]\n%.0f studs", status, dist)
                                lbl.Parent = bb

                                bb.Parent = hp
                                table.insert(hookESPObjects, bb)
                            end
                        end
                    end)
                    task.wait(1.5)
                end
                cleanHookESP()
            end)
        end
    })

    -- Immediately sync role-based ESP on load if already in an active match
    task.defer(function()
        if vdESPState.autoRoleESPEnabled then
            local initRole = vdESPState.detectRole()
            if initRole ~= "Lobby" and vdESPState.applyRoleESPs(initRole) then
                vdESPState.lastAppliedRole = initRole
            end
        end
    end)
end

-- ============================================================
-- WALL & OBSTACLE REMOVER (KEEPS GENERATORS & FLOORS 100% INTACT)
-- ============================================================
do
    local removeWallsEnabled = false
    -- v1.50 (LEAK FIX): weak keys + explicit pruning. The table used to hold a STRONG
    -- reference to every wall of every streamed-in map and the entries were never
    -- removed while the feature stayed on -> one whole (previous) map stayed in memory
    -- per match until the client ran out of memory. Weak keys let the dead parts go,
    -- the prune removes them immediately instead of waiting for the garbage collector.
    local removedWallParts = setmetatable({}, { __mode = "k" })
    local wallStreamConn = nil
    local lastWallPruneTick = 0

    -- Drops the bookkeeping of parts that are no longer in the workspace (old map).
    local function pruneRemovedWallParts(force)
        local now = tick()
        if not force and (now - (lastWallPruneTick or 0)) < 3.0 then return end
        lastWallPruneTick = now
        local dead = nil
        for part in pairs(removedWallParts) do
            if not part or not part.Parent then
                dead = dead or {}
                dead[#dead + 1] = part
            end
        end
        if dead then
            for _, part in ipairs(dead) do
                removedWallParts[part] = nil
            end
        end
    end

    local function isProtectedObject(part)
        if not part:IsA("BasePart") then return true end
        if part:IsA("Terrain") then return true end

        -- 1. Check Character / Player / NPC protection
        local model = part:FindFirstAncestorOfClass("Model")
        if model then
            if model:FindFirstChildOfClass("Humanoid") then return true end
            if model.Name == "Character" or model.Name == "Player" then return true end
        end

        local name = string.lower(part.Name)
        local pName = part.Parent and string.lower(part.Parent.Name) or ""

        -- 2. Generators (100% Protected - Never Remove)
        if string.find(name, "gen") or string.find(name, "repair") or string.find(name, "motor") or string.find(name, "engine") then
            return true
        end
        if string.find(pName, "gen") or string.find(pName, "repair") or string.find(pName, "motor") or string.find(pName, "engine") then
            return true
        end
        if part:FindFirstChild("RepairPoint") or part:FindFirstChild("RepairPrompt") or (part.Parent and part.Parent:FindFirstChild("RepairPoint")) then
            return true
        end

        -- 3. Floor / Ground / Walkable surfaces (100% Protected to prevent void falling)
        local floorKeywords = {
            "floor", "ground", "base", "baseplate", "road", "path", "grass",
            "terrain", "sidewalk", "pavement", "soil", "dirt", "plate",
            "bottom", "foundation", "surface", "walkable", "stair", "ramp"
        }
        for _, kw in ipairs(floorKeywords) do
            if string.find(name, kw) or string.find(pName, kw) then
                return true
            end
        end

        -- Horizontal slab detection: low vertical thickness (Y <= 3.5) with broad horizontal area (X >= 8 and Z >= 8)
        local sz = part.Size
        if sz.Y <= 3.5 and sz.X >= 8 and sz.Z >= 8 then
            return true
        end

        -- 4. Interactive game objectives & escape routes
        if string.find(name, "hook") or string.find(pName, "hook")
            or string.find(name, "lever") or string.find(pName, "lever")
            or string.find(name, "exit") or string.find(pName, "exit")
            or string.find(name, "gate") or string.find(pName, "gate")
            or string.find(name, "pallet") or string.find(pName, "pallet")
            or string.find(name, "window") or string.find(pName, "window")
            or string.find(name, "vault") or string.find(pName, "vault")
            or string.find(name, "spawn") or string.find(pName, "spawn") then
            return true
        end

        return false
    end

    local function applyWallRemoval(part)
        if not part:IsA("BasePart") then return end
        pruneRemovedWallParts(false)
        if isProtectedObject(part) then return end
        if not part.CanCollide and part.Transparency >= 0.95 then return end

        if not removedWallParts[part] then
            local savedDecals = {}
            for _, child in ipairs(part:GetChildren()) do
                if child:IsA("Decal") or child:IsA("Texture") then
                    savedDecals[child] = child.Transparency
                end
            end

            removedWallParts[part] = {
                CanCollide = part.CanCollide,
                Transparency = part.Transparency,
                CastShadow = part.CastShadow,
                Decals = savedDecals
            }
        end

        part.CanCollide = false
        part.Transparency = 1
        part.CastShadow = false
        for _, child in ipairs(part:GetChildren()) do
            if child:IsA("Decal") or child:IsA("Texture") then
                child.Transparency = 1
            end
        end
    end

    local function restoreAllWalls()
        if wallStreamConn then
            pcall(function() wallStreamConn:Disconnect() end)
            wallStreamConn = nil
        end

        for part, saved in pairs(removedWallParts) do
            if part and part.Parent then
                pcall(function()
                    part.CanCollide = saved.CanCollide
                    part.Transparency = saved.Transparency
                    part.CastShadow = saved.CastShadow
                    if saved.Decals then
                        for decal, trans in pairs(saved.Decals) do
                            if decal and decal.Parent then
                                decal.Transparency = trans
                            end
                        end
                    end
                end)
            end
        end
        pruneRemovedWallParts(true)
        removedWallParts = setmetatable({}, { __mode = "k" })
    end

    local function executeWallRemoval()
        local descendants = workspace:GetDescendants()
        local count = 0
        for i = 1, #descendants do
            if not removeWallsEnabled then break end
            local obj = descendants[i]
            if obj and obj:IsA("BasePart") then
                applyWallRemoval(obj)
                count = count + 1
                if count % 300 == 0 then
                    task.wait()
                end
            end
        end

        if not wallStreamConn and removeWallsEnabled then
            wallStreamConn = workspace.DescendantAdded:Connect(function(descendant)
                if not removeWallsEnabled then return end
                if descendant and descendant:IsA("BasePart") then
                    task.defer(function()
                        if removeWallsEnabled and descendant and descendant.Parent then
                            applyWallRemoval(descendant)
                        end
                    end)
                end
            end)
        end
    end

    V_ESPSection:Toggle({
        Title = "Remove All Walls & Obstacles",
        Description = "Removes all walls & obstacles client-side (generators & floor remain 100% intact)",
        Default = false,
        Callback = function(v)
            removeWallsEnabled = v
            if not v then
                restoreAllWalls()
                return
            end

            task.spawn(executeWallRemoval)
        end
    })
end

-- ============================================================
-- 3. AUTOMATIC PERFECT SKILL CHECK & NO SKILL CHECK ENGINE
-- ============================================================
do
local perfectSkillcheckEnabled = true
autoSkillCheckEnabled = true
local noSkillCheckEnabled = false
local hiddenElements = {}
local skillcheckConn = nil
local skillcheckManualConn = nil
-- v1.50: the original implementations are remembered so they can be RESTORED.
-- `hookmetamethod(game, "__namecall", ...)` and `hookfunction(<remote>.FireServer, ...)`
-- replace the function FOREVER - without a restore, the next execution of the script
-- hooked the ALREADY hooked function and every remote fire of the entire game went
-- through one more interceptor (and one more generator resolution) per run.
local vdOriginalNamecall = nil
local vdHookedFireServers = {}
local skillcheckHooked = false
local skillcheckHiderHooked = false
local skillcheckRemoteHooked = false
local lastSkillCheckSolvedTime = 0

-- Visual stealth suppressor for "No Skill Check": hides UI cleanly via transparency without moving off-screen
local function applyStealthHider(check, gui)
    if not check then return end
    pcall(function()
        if check:IsA("GuiObject") then
            if not hiddenElements[check] then
                hiddenElements[check] = {
                    bg = check.BackgroundTransparency,
                    img = check:IsA("ImageLabel") and check.ImageTransparency or nil
                }
            end
            check.BackgroundTransparency = 1
            if check:IsA("ImageLabel") then
                check.ImageTransparency = 1
            end
        end

        for _, desc in ipairs(check:GetDescendants()) do
            if not hiddenElements[desc] then
                hiddenElements[desc] = {
                    bg = desc:IsA("GuiObject") and desc.BackgroundTransparency or nil,
                    img = desc:IsA("ImageLabel") and desc.ImageTransparency or nil,
                    txt = desc:IsA("TextLabel") and desc.TextTransparency or nil,
                    vol = desc:IsA("Sound") and desc.Volume or nil
                }
            end
            if desc:IsA("ImageLabel") or desc:IsA("ImageButton") then
                desc.ImageTransparency = 1
                desc.BackgroundTransparency = 1
            elseif desc:IsA("TextLabel") or desc:IsA("TextButton") then
                desc.TextTransparency = 1
                desc.BackgroundTransparency = 1
            elseif desc:IsA("Frame") then
                desc.BackgroundTransparency = 1
            elseif desc:IsA("UIGradient") then
                desc.Transparency = NumberSequence.new(1)
            elseif desc:IsA("Sound") then
                desc.Volume = 0
                if desc.Playing then desc:Stop() end
            end
        end

        if gui then
            for _, s in ipairs(gui:GetDescendants()) do
                if s:IsA("Sound") and s.Playing then
                    s.Volume = 0
                    s:Stop()
                end
            end
        end
    end)
end

local function restoreCheckVisuals()
    pcall(function()
        for elem, orig in pairs(hiddenElements) do
            if elem and elem.Parent then
                pcall(function()
                    if orig.bg ~= nil and elem:IsA("GuiObject") then
                        elem.BackgroundTransparency = orig.bg
                    end
                    if orig.img ~= nil and (elem:IsA("ImageLabel") or elem:IsA("ImageButton")) then
                        elem.ImageTransparency = orig.img
                    end
                    if orig.txt ~= nil and (elem:IsA("TextLabel") or elem:IsA("TextButton")) then
                        elem.TextTransparency = orig.txt
                    end
                    if orig.vol ~= nil and elem:IsA("Sound") then
                        elem.Volume = orig.vol
                    end
                    if elem:IsA("UIGradient") then
                        elem.Transparency = NumberSequence.new(0)
                    end
                end)
            end
        end
        hiddenElements = {}
    end)
end

-- Helper to check if a GuiObject is truly active, rendered and visible on screen
local function isGuiElementTrulyVisible(elem, rootGui)
    if not elem or not elem:IsA("GuiObject") or not elem.Visible then return false end
    if elem.AbsoluteSize.X < 5 or elem.AbsoluteSize.Y < 5 then return false end
    local cur = elem.Parent
    while cur and cur ~= rootGui and cur:IsA("GuiObject") do
        if not cur.Visible then return false end
        if cur:IsA("CanvasGroup") and cur.GroupTransparency >= 0.95 then return false end
        cur = cur.Parent
    end
    return true
end

-- Helper to find active SkillCheck Gui in PlayerGui (Cached O(1) fast-path so RenderStepped never scans tree idle)
local function getActiveSkillCheckGui()
    if vdESPState and vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded() then
        return nil, nil
    end
    local pg = player:FindFirstChild("PlayerGui")
    if not pg then return nil, nil end

    if vdESPState and vdESPState.skillcheckCachedGui and vdESPState.skillcheckCachedCheck then
        local cg = vdESPState.skillcheckCachedGui
        local cc = vdESPState.skillcheckCachedCheck
        if cg.Parent == pg and cc.Parent then
            if (not cg:IsA("ScreenGui") or cg.Enabled) and isGuiElementTrulyVisible(cc, cg) then
                return cg, cc
            end
            -- Cache is valid but prompt is currently hidden: re-scan at most every 0.35s
            if (os.clock() - (vdESPState.skillcheckLastScanTick or 0)) < 0.35 then
                return nil, nil
            end
        else
            vdESPState.skillcheckCachedGui = nil
            vdESPState.skillcheckCachedCheck = nil
        end
    end

    local nowClock = os.clock()
    if vdESPState and (nowClock - (vdESPState.skillcheckLastScanTick or 0)) < 0.25 then
        return nil, nil
    end
    if vdESPState then
        vdESPState.skillcheckLastScanTick = nowClock
    end

    local candidateGuiNames = {
        "SkillCheckPromptGui",
        "SkillCheckPromptGui-con",
        "SkillCheckGui",
        "SkillCheck",
        "QTEPromptGui",
        "QTEGui",
        "QTE"
    }

    for _, name in ipairs(candidateGuiNames) do
        local gui = pg:FindFirstChild(name)
        if gui and (gui:IsA("ScreenGui") or gui:IsA("BillboardGui")) then
            if not gui:IsA("ScreenGui") or gui.Enabled then
                local check = gui:FindFirstChild("Check", true) or gui:FindFirstChild("Wheel", true) or gui:FindFirstChild("SkillCheck", true)
                if check then
                    if vdESPState then
                        vdESPState.skillcheckCachedGui = gui
                        vdESPState.skillcheckCachedCheck = check
                    end
                    if isGuiElementTrulyVisible(check, gui) then
                        return gui, check
                    end
                end
            end
        end
    end

    -- Dynamic fallback: search enabled ScreenGuis with "skill" or "qte" in their name
    for _, gui in ipairs(pg:GetChildren()) do
        if gui:IsA("ScreenGui") and gui.Enabled then
            local gName = gui.Name:lower()
            if (gName:find("skill") or gName:find("qte")) and not gName:find("mob") and not gName:find("hud") and not gName:find("control") and not gName:find("progress") then
                local check = gui:FindFirstChild("Check", true) or gui:FindFirstChild("Wheel", true) or gui:FindFirstChild("SkillCheck", true)
                if check then
                    if vdESPState then
                        vdESPState.skillcheckCachedGui = gui
                        vdESPState.skillcheckCachedCheck = check
                    end
                    if isGuiElementTrulyVisible(check, gui) then
                        return gui, check
                    end
                end
            end
        end
    end

    return nil, nil
end

-- Helper to inspect Check frame and locate dynamic needle & target zone (Great / Good)
local function evaluateSkillCheckFrame(check, lastRotTable)
    if not check then return nil, nil, nil, {} end

    local needle = nil
    local greatZone = nil
    local goodZone = nil
    local rotatingCandidates = {}
    local staticRotatedElements = {}
    local allCandidates = {}

    for _, child in ipairs(check:GetDescendants()) do
        if child:IsA("GuiObject") or child:IsA("UIGradient") then
            local low = child.Name:lower()
            local curRot = (child:IsA("UIGradient") and child.Rotation or child.Rotation) % 360
            table.insert(allCandidates, child)

            if low:find("needle") or low:find("pointer") or low:find("indicator") or low:find("arrow") or low:find("cursor") or low:find("rotator") or low:find("spinner") or low:find("hand") or low:find("bar") or low:find("line") then
                needle = child
            elseif low:find("great") or low:find("perfect") or low:find("bonus") or low:find("sweet") or low:find("white") or low:find("zone2") then
                greatZone = child
            elseif low:find("good") or low:find("success") or low:find("target") or low:find("zone") or low:find("hit") or low:find("area") or low:find("slice") or low:find("arc") then
                goodZone = child
            end

            -- Detect white-colored sector (Great Zone in Violence District / DbD)
            if not greatZone and child:IsA("GuiObject") and curRot ~= 0 then
                local col = child:IsA("ImageLabel") and child.ImageColor3 or child.BackgroundColor3
                if col.R > 0.88 and col.G > 0.88 and col.B > 0.88 then
                    greatZone = child
                end
            end

            if lastRotTable then
                local prevRot = lastRotTable[child]
                if prevRot ~= nil then
                    local delta = math.abs((curRot - prevRot + 180) % 360 - 180)
                    if delta > 0.05 then
                        table.insert(rotatingCandidates, { elem = child, delta = delta })
                    end
                end
            end

            if curRot ~= 0 and child.Name ~= "Space" and child.Name ~= "key" and not low:find("bg") and not low:find("back") and not low:find("border") then
                table.insert(staticRotatedElements, { elem = child, rot = curRot })
            end
        end
    end

    if not needle and #rotatingCandidates > 0 then
        table.sort(rotatingCandidates, function(a, b) return a.delta > b.delta end)
        needle = rotatingCandidates[1].elem
    end

    if not needle then
        for _, child in ipairs(allCandidates) do
            if child:IsA("GuiObject") and child.Name ~= "Space" and child.Name ~= "key" then
                local sz = child.AbsoluteSize
                if (sz.X > 0 and sz.Y > 0) and (sz.X / sz.Y > 4 or sz.Y / sz.X > 4) then
                    needle = child
                    break
                end
            end
        end
    end

    local targetZone = greatZone or goodZone
    if not targetZone and #staticRotatedElements > 0 then
        for _, item in ipairs(staticRotatedElements) do
            if item.elem ~= needle and not item.elem:IsDescendantOf(needle) then
                targetZone = item.elem
                break
            end
        end
    end

    return needle, targetZone, greatZone, allCandidates
end

-- Resolve target rotation angle for guaranteed Great / Perfect hit
local function resolveTargetRotation(targetZone, greatZone, check)
    if greatZone then
        local r = (greatZone:IsA("UIGradient") and greatZone.Rotation or greatZone.Rotation) % 360
        if r ~= 0 then return r end
    end
    if targetZone then
        local r = (targetZone:IsA("UIGradient") and targetZone.Rotation or targetZone.Rotation) % 360
        if r ~= 0 then return r end
    end
    if check then
        local targetVal = check:GetAttribute("TargetAngle") or check:GetAttribute("SuccessAngle") or check:GetAttribute("GreatAngle")
        if typeof(targetVal) == "number" then return targetVal % 360 end
        for _, ch in ipairs(check:GetChildren()) do
            if ch:IsA("NumberValue") or ch:IsA("IntValue") then
                local low = ch.Name:lower()
                if low:find("target") or low:find("angle") or low:find("great") or low:find("rot") then
                    return ch.Value % 360
                end
            end
        end
    end
    return 130
end

-- Snap needle directly onto Great Zone (Turns skillcheck into an All-Time Great Zone!)
local function snapNeedleToGreatZone(needle, targetRot)
    if not needle then return end
    pcall(function()
        if needle:IsA("UIGradient") then
            needle.Rotation = targetRot
        else
            needle.Rotation = targetRot
            local grad = needle:FindFirstChildOfClass("UIGradient")
            if grad then
                grad.Rotation = targetRot
            end
            for _, ch in ipairs(needle:GetChildren()) do
                if ch:IsA("GuiObject") or ch:IsA("UIGradient") then
                    pcall(function() ch.Rotation = targetRot end)
                end
            end
        end
    end)
end

-- Helper to resolve the true Generator model instance expected by the server
-- v1.50 (HEAVY LOOP FIX): `getnilinstances()` materialises a table of EVERY
-- unparented instance in the game. On a streamed map that is thousands of entries, and
-- resolveGeneratorInstance() is called several times per second (the repair pulses, the
-- skillcheck FireServer hooks). The list is therefore cached for a short window and the
-- resolved generator is memoised per repair point, so the hot path no longer rebuilds
-- and rescans the whole nil-instance list every call.
local genResolveMemo = setmetatable({}, { __mode = "k" })
local genNilListCache = { list = nil, exp = 0 }

local function getCachedNilInstances()
    local now = tick()
    if genNilListCache.list and now < genNilListCache.exp then
        return genNilListCache.list
    end
    if typeof(getnilinstances) ~= "function" then return nil end
    local success, nilList = pcall(getnilinstances)
    if not success or typeof(nilList) ~= "table" then return nil end
    genNilListCache.list = nilList
    genNilListCache.exp = now + 2.0
    return nilList
end

local function resolveGeneratorInstance(point, fallbackModel)
    -- Memoised result (v1.50): a repair point always resolves to the same generator
    -- model, so the expensive nil-instance scan is only paid once per point.
    if point and typeof(point) == "Instance" then
        local memo = genResolveMemo[point]
        if memo and memo.model and memo.model.Parent and memo.model:IsDescendantOf(workspace)
            and tick() < memo.exp then
            return memo.model
        end
    end
    -- 1. If point is provided, inspect point's immediate hierarchy
    if point and typeof(point) == "Instance" then
        if point.Parent and point.Parent.Name == "Generator" then
            return point.Parent
        end
        local genAncestor = point:FindFirstAncestor("Generator")
        if genAncestor then
            return genAncestor
        end
        if point.Parent then
            local childGen = point.Parent:FindFirstChild("Generator")
            if childGen and (childGen:IsA("Model") or childGen:IsA("Folder") or childGen:IsA("BasePart")) then
                return childGen
            end
        end
    end

    -- 2. Check fallbackModel if provided
    if fallbackModel and typeof(fallbackModel) == "Instance" then
        if fallbackModel.Name == "Generator" then
            return fallbackModel
        end
        local childGen = fallbackModel:FindFirstChild("Generator")
        if childGen and (childGen:IsA("Model") or childGen:IsA("Folder") or childGen:IsA("BasePart")) then
            return childGen
        end
    end

    -- 3. Search getnilinstances() if available for an unparented/nil Generator instance
    -- (v1.50: the list comes from the SHORT-LIVED CACHE - rebuilding it on every call
    --  was one of the heaviest operations in the whole script.)
    do
        local nilList = getCachedNilInstances()
        if nilList then
            if point and typeof(point) == "Instance" then
                for _, inst in ipairs(nilList) do
                    if typeof(inst) == "Instance" and inst.Name == "Generator" then
                        if point.Parent == inst or point:IsDescendantOf(inst) then
                            return inst
                        end
                    end
                end
                local pPos = nil
                pcall(function() pPos = point.Position end)
                if pPos then
                    local bestInst = nil
                    local bestDist = 25
                    for _, inst in ipairs(nilList) do
                        if typeof(inst) == "Instance" and inst.Name == "Generator" then
                            local body = inst:FindFirstChild("GeneratorBody") or inst.PrimaryPart or inst:FindFirstChildWhichIsA("BasePart")
                            if body and body.Position then
                                local d = (body.Position - pPos).Magnitude
                                if d < bestDist then
                                    bestDist = d
                                    bestInst = inst
                                end
                            end
                        end
                    end
                    if bestInst then
                        return bestInst
                    end
                end
            end
            for _, inst in ipairs(nilList) do
                if typeof(inst) == "Instance" and inst.Name == "Generator" then
                    if point and typeof(point) == "Instance" then
                        genResolveMemo[point] = { model = inst, exp = tick() + 3.0 }
                    end
                    return inst
                end
            end
        end
    end

    -- 4. Fallback: direct parent if it's a Model
    if point and typeof(point) == "Instance" and point.Parent and point.Parent:IsA("Model") then
        return point.Parent
    end

    return fallbackModel or (point and point.Parent)
end
vdESPState.resolveGeneratorInstance = resolveGeneratorInstance

-- Helper to locate active Generator and GeneratorPoint context
local function findActiveRepairContext()
    local myChar = player.Character
    if not myChar then return nil, nil, nil end
    local hrp = myChar:FindFirstChild("HumanoidRootPart")

    local genModel = lastCapturedGenModel
    local targetPoint = lastCapturedGenPoint

    if not targetPoint or not targetPoint.Parent then
        targetPoint = currentRepairPoint
    end

    if not targetPoint or not targetPoint.Parent then
        if hrp then
            local pPos = hrp.Position
            local closestDist = 25

            -- 1. Check workspace.Map.Generators and workspace.Map["new Generators"]
            pcall(function()
                local map = workspace:FindFirstChild("Map")
                local gens = map and (map:FindFirstChild("Generators") or map:FindFirstChild("new Generators"))
                if gens then
                    for _, gen in ipairs(gens:GetChildren()) do
                        for _, child in ipairs(gen:GetChildren()) do
                            if child:IsA("BasePart") and child.Name:find("GeneratorPoint") then
                                local d = (child.Position - pPos).Magnitude
                                if d < closestDist then
                                    closestDist = d
                                    targetPoint = child
                                    genModel = gen
                                end
                            end
                        end
                    end
                end
            end)

            -- 2. CollectionService tagged points
            if not targetPoint and CollectionService then
                for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                    if pt:IsA("BasePart") then
                        local d = (pt.Position - pPos).Magnitude
                        if d < closestDist then
                            closestDist = d
                            targetPoint = pt
                        end
                    end
                end
            end

            -- 3. General workspace fallback
            if not targetPoint then
                for _, desc in ipairs(workspace:GetDescendants()) do
                    if desc:IsA("BasePart") and desc.Name:find("GeneratorPoint") then
                        local d = (desc.Position - pPos).Magnitude
                        if d < closestDist then
                            closestDist = d
                            targetPoint = desc
                        end
                    end
                end
            end
        end
    end

    if targetPoint then
        genModel = resolveGeneratorInstance(targetPoint, genModel)
    end

    local ms = myChar:FindFirstChild("CheckInterractable") or myChar:FindFirstChild("motherscript")
    local requestId = lastCapturedRepairRequestId
        or (ms and (ms:GetAttribute("RepairRequestId") or ms:GetAttribute("requestId") or ms:GetAttribute("SessionId")))
        or myChar:GetAttribute("RepairRequestId")
        or player:GetAttribute("RepairRequestId")
        or HttpService:GenerateGUID(false)

    return genModel, targetPoint, requestId
end

-- Primary Network Remote: Directly fires SkillCheckResultEvent to Server (100% Guaranteed Perfect Server-Side)
local function fireSkillCheckSuccessRemote()
    pcall(function()
        local remotes = getVDRemotes()
        local myChar = player.Character
        if not myChar then return end

        if remotes.Generator and remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
            local genModel, genPoint, requestId = findActiveRepairContext()
            local actualGenModel = resolveGeneratorInstance(genPoint, genModel)
            if actualGenModel and genPoint then
                pcall(function()
                    remotes.Generator.SkillCheckResultEvent:FireServer(
                        "success",
                        1,
                        actualGenModel,
                        genPoint,
                        requestId,
                        { player.Name }
                    )
                end)
            end
        end
        if remotes.Healing and remotes.Healing:FindFirstChild("SkillCheckResultEvent") then
            if myChar:GetAttribute("isHealing") then
                local healRequestId = lastCapturedHealRequestId
                    or myChar:GetAttribute("HealRequestId")
                    or HttpService:GenerateGUID(false)
                pcall(function()
                    remotes.Healing.SkillCheckResultEvent:FireServer(
                        "success",
                        1,
                        myChar,
                        healRequestId,
                        myChar
                    )
                end)
            end
        end
    end)
end

-- Metamethod & Function Interception Hook: Intercepts game remotes to capture live context and mutate any "fail" packet into "success"
local function hookSkillCheckRemotes()
    if skillcheckRemoteHooked then return end
    skillcheckRemoteHooked = true

    local newc = (typeof(newcclosure) == "function") and newcclosure or function(f) return f end
    local upk = unpack or table.unpack

    -- 1. Metamethod Hook (__namecall)
    pcall(function()
        if typeof(hookmetamethod) == "function" then
            local oldNamecall
            oldNamecall = hookmetamethod(game, "__namecall", newc(function(self, ...)
                local method = (typeof(getnamecallmethod) == "function" and getnamecallmethod()) or (typeof(get_namecall_method) == "function" and get_namecall_method())
                if method and (method == "FireServer" or method == "fireServer") and typeof(self) == "Instance" then
                    local sName = self.Name
                    if sName == "SkillCheckResultEvent" then
                        local args = { ... }
                        local parentName = self.Parent and self.Parent.Name or ""
                        if parentName == "Generator" or parentName == "Remotes" or parentName == "" then
                            if args[4] and typeof(args[4]) == "Instance" then
                                lastCapturedGenPoint = args[4]
                            end
                            if args[3] and typeof(args[3]) == "Instance" then
                                lastCapturedGenModel = resolveGeneratorInstance(args[4], args[3])
                            end
                            if typeof(args[5]) == "string" and args[5] ~= "" then
                                lastCapturedRepairRequestId = args[5]
                            end

                            if perfectSkillcheckEnabled or noSkillCheckEnabled then
                                args[1] = "success"
                                args[2] = 1
                                if not args[4] or typeof(args[4]) ~= "Instance" then
                                    args[4] = lastCapturedGenPoint
                                end
                                local resolvedGen = resolveGeneratorInstance(args[4], args[3] or lastCapturedGenModel)
                                args[3] = resolvedGen or lastCapturedGenModel or args[3]
                                if not args[5] or typeof(args[5]) ~= "string" or args[5] == "" then
                                    args[5] = lastCapturedRepairRequestId or HttpService:GenerateGUID(false)
                                end
                                args[6] = { player.Name }
                                unlockCameraAndMovement()
                                task.delay(0.05, unlockCameraAndMovement)
                                return oldNamecall(self, upk(args))
                            end
                        elseif parentName == "Healing" then
                            if typeof(args[4]) == "string" and args[4] ~= "" then
                                lastCapturedHealRequestId = args[4]
                            end
                            if perfectSkillcheckEnabled or noSkillCheckEnabled then
                                args[1] = "success"
                                args[2] = 1
                                if not args[3] or typeof(args[3]) ~= "Instance" then
                                    args[3] = player.Character
                                end
                                if not args[5] or typeof(args[5]) ~= "Instance" then
                                    args[5] = player.Character
                                end
                                unlockCameraAndMovement()
                                task.delay(0.05, unlockCameraAndMovement)
                                return oldNamecall(self, upk(args))
                            end
                        end
                    elseif sName == "RepairEvent" then
                        local args = { ... }
                        if args[1] and typeof(args[1]) == "Instance" then
                            lastCapturedGenPoint = args[1]
                            lastCapturedGenModel = resolveGeneratorInstance(args[1], args[1].Parent)
                        end
                        if typeof(args[4]) == "string" and args[4] ~= "" then
                            lastCapturedRepairRequestId = args[4]
                        end
                    elseif sName == "HealEvent" then
                        local args = { ... }
                        if typeof(args[3]) == "string" and args[3] ~= "" then
                            lastCapturedHealRequestId = args[3]
                        end
                    end
                end
                return oldNamecall(self, ...)
            end))
            -- v1.50: remember the original so the hook can be RESTORED on shutdown.
            vdOriginalNamecall = oldNamecall
        end
    end)

    -- 2. Direct Function Hook (targetRemote.FireServer)
    pcall(function()
        if typeof(hookfunction) == "function" then
            local remotes = getVDRemotes()
            if remotes.Generator and remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
                local remoteObj = remotes.Generator.SkillCheckResultEvent
                local oldFireServer
                oldFireServer = hookfunction(remoteObj.FireServer, newc(function(self, ...)
                    local args = { ... }
                    if args[4] and typeof(args[4]) == "Instance" then
                        lastCapturedGenPoint = args[4]
                    end
                    if args[3] and typeof(args[3]) == "Instance" then
                        lastCapturedGenModel = resolveGeneratorInstance(args[4], args[3])
                    end
                    if typeof(args[5]) == "string" and args[5] ~= "" then
                        lastCapturedRepairRequestId = args[5]
                    end

                    if perfectSkillcheckEnabled or noSkillCheckEnabled then
                        args[1] = "success"
                        args[2] = 1
                        if not args[4] or typeof(args[4]) ~= "Instance" then
                            args[4] = lastCapturedGenPoint
                        end
                        local resolvedGen = resolveGeneratorInstance(args[4], args[3] or lastCapturedGenModel)
                        args[3] = resolvedGen or lastCapturedGenModel or args[3]
                        if not args[5] or typeof(args[5]) ~= "string" or args[5] == "" then
                            args[5] = lastCapturedRepairRequestId or HttpService:GenerateGUID(false)
                        end
                        args[6] = { player.Name }
                        unlockCameraAndMovement()
                        task.delay(0.05, unlockCameraAndMovement)
                        return oldFireServer(self, upk(args))
                    end
                    return oldFireServer(self, ...)
                end))
                vdHookedFireServers[remoteObj] = oldFireServer
            end
            if remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                local repRemote = remotes.Generator.RepairEvent
                local oldRepFire
                oldRepFire = hookfunction(repRemote.FireServer, newc(function(self, ...)
                    local args = { ... }
                    if args[1] and typeof(args[1]) == "Instance" then
                        lastCapturedGenPoint = args[1]
                        lastCapturedGenModel = resolveGeneratorInstance(args[1], args[1].Parent)
                    end
                    if typeof(args[4]) == "string" and args[4] ~= "" then
                        lastCapturedRepairRequestId = args[4]
                    end
                    return oldRepFire(self, ...)
                end))
                vdHookedFireServers[repRemote] = oldRepFire
            end
            if remotes.Healing and remotes.Healing:FindFirstChild("SkillCheckResultEvent") then
                local healRemote = remotes.Healing.SkillCheckResultEvent
                local oldHealFire
                oldHealFire = hookfunction(healRemote.FireServer, newc(function(self, ...)
                    local args = { ... }
                    if typeof(args[4]) == "string" and args[4] ~= "" then
                        lastCapturedHealRequestId = args[4]
                    end
                    if perfectSkillcheckEnabled or noSkillCheckEnabled then
                        args[1] = "success"
                        args[2] = 1
                        if not args[3] or typeof(args[3]) ~= "Instance" then
                            args[3] = player.Character
                        end
                        if not args[5] or typeof(args[5]) ~= "Instance" then
                            args[5] = player.Character
                        end
                        unlockCameraAndMovement()
                        task.delay(0.05, unlockCameraAndMovement)
                        return oldHealFire(self, upk(args))
                    end
                    return oldHealFire(self, ...)
                end))
                vdHookedFireServers[healRemote] = oldHealFire
            end
        end
    end)
end

-- Standalone skillcheck trigger execution (Pure Network Remote & Needle Sync, Zero Tap Interference)
local function triggerPerfectHit(check, gui, needle, targetRot)
    task.spawn(function()
        pcall(function()
            -- 0. Direct server remote confirmation (Guaranteed Server-Side Great: "success", 1, genModel, genPoint, requestId, { player.Name })
            fireSkillCheckSuccessRemote()

            -- 1. Snap needle directly onto Great Zone for perfect visual alignment
            if needle then
                snapNeedleToGreatZone(needle, targetRot)
            end

            -- Maintain needle lock for next 3 frames to defeat script race condition
            for i = 1, 3 do
                task.wait(0.016)
                if needle then
                    snapNeedleToGreatZone(needle, targetRot)
                end
            end

            -- Clean camera and movement unlock
            unlockCameraAndMovement()
            task.delay(0.08, unlockCameraAndMovement)
        end)
    end)
end

-- Anti-Fail Safety Hook: blocks failure animation on client side & resets camera
local function hookSkillCheckFailPrevention()
    if skillcheckHooked then return end
    skillcheckHooked = true

    pcall(function()
        local remotes = getVDRemotes()
        if remotes.Generator and remotes.Generator:FindFirstChild("SkillCheckFailEvent") then
            pcall(function()
                remotes.Generator.SkillCheckFailEvent.OnClientEvent:Connect(function()
                    task.spawn(function()
                        unlockCameraAndMovement()
                        task.wait(0.1)
                        unlockCameraAndMovement()
                        task.wait(0.3)
                        unlockCameraAndMovement()
                        task.wait(0.7)
                        unlockCameraAndMovement()
                    end)
                end)
            end)
        end
        if remotes.Healing and remotes.Healing:FindFirstChild("SkillCheckFailEvent") then
            pcall(function()
                remotes.Healing.SkillCheckFailEvent.OnClientEvent:Connect(function()
                    task.spawn(function()
                        unlockCameraAndMovement()
                        task.wait(0.1)
                        unlockCameraAndMovement()
                        task.wait(0.3)
                        unlockCameraAndMovement()
                        task.wait(0.7)
                        unlockCameraAndMovement()
                    end)
                end)
            end)
        end
    end)
end

-- Instant Popup Suppressor for "No Skill Check"
local function hookSkillCheckHider()
    if skillcheckHiderHooked then return end
    skillcheckHiderHooked = true

    pcall(function()
        local pg = player:FindFirstChild("PlayerGui")
        if not pg then return end

        local function watchGui(gui)
            if not gui or not (gui:IsA("ScreenGui") or gui:IsA("BillboardGui")) then return end
            local gName = gui.Name:lower()
            if gName:find("skill") or gName:find("qte") then
                local check = gui:FindFirstChild("Check", true) or gui:FindFirstChild("Wheel", true) or gui:FindFirstChild("SkillCheck", true)
                if check and check:IsA("GuiObject") then
                    check:GetPropertyChangedSignal("Visible"):Connect(function()
                        if noSkillCheckEnabled and check.Visible then
                            applyStealthHider(check, gui)
                        elseif not noSkillCheckEnabled then
                            restoreCheckVisuals()
                        end
                    end)
                end
                if gui:IsA("ScreenGui") then
                    gui:GetPropertyChangedSignal("Enabled"):Connect(function()
                        if noSkillCheckEnabled and gui.Enabled then
                            local c = gui:FindFirstChild("Check", true) or gui:FindFirstChild("Wheel", true) or gui:FindFirstChild("SkillCheck", true)
                            if c and c:IsA("GuiObject") then
                                applyStealthHider(c, gui)
                            end
                        elseif not noSkillCheckEnabled then
                            restoreCheckVisuals()
                        end
                    end)
                end
            end
        end

        for _, g in ipairs(pg:GetChildren()) do
            watchGui(g)
        end
        pg.ChildAdded:Connect(watchGui)
    end)
end

local function startSkillcheckWatcher()
    if skillcheckConn then
        pcall(function() skillcheckConn:Disconnect() end)
        skillcheckConn = nil
    end
    if skillcheckManualConn then
        pcall(function() skillcheckManualConn:Disconnect() end)
        skillcheckManualConn = nil
    end

    hookSkillCheckRemotes()
    hookSkillCheckFailPrevention()
    hookSkillCheckHider()

    local promptOpenTick = 0
    local promptHandled = false
    local promptHandledTick = 0
    local rotHistory = {}

    -- Manual Tap / Key Hook: If user taps/presses manually at ANY time, snap needle to Great Zone and solve instantly!
    skillcheckManualConn = UserInputService.InputBegan:Connect(function(input, processed)
        if not perfectSkillcheckEnabled and not noSkillCheckEnabled then return end
        local isTriggerInput = (input.UserInputType == Enum.UserInputType.Keyboard and (input.KeyCode == Enum.KeyCode.Space or input.KeyCode == (Enum.KeyCode[player:GetAttribute("kb_skillcheck") or "Space"] or Enum.KeyCode.Space)))
            or (input.UserInputType == Enum.UserInputType.Touch)
            or (input.UserInputType == Enum.UserInputType.MouseButton1)
            or (input.UserInputType == Enum.UserInputType.Gamepad1 and input.KeyCode == Enum.KeyCode.ButtonL1)

        if isTriggerInput then
            local gui, check = getActiveSkillCheckGui()
            if check and check.Visible then
                local needle, targetZone, greatZone = evaluateSkillCheckFrame(check, rotHistory)
                local targetRot = resolveTargetRotation(targetZone, greatZone, check)
                if needle then
                    snapNeedleToGreatZone(needle, targetRot)
                end
                if not promptHandled and (tick() - lastSkillCheckSolvedTime > 0.15) then
                    promptHandled = true
                    promptHandledTick = os.clock()
                    lastSkillCheckSolvedTime = tick()
                    triggerPerfectHit(check, gui, needle, targetRot)
                end
            end
        end
    end)

    -- RenderStepped 60FPS+ high-precision autonomous watcher & instant Great execution
    skillcheckConn = RunService.RenderStepped:Connect(function()
        if not perfectSkillcheckEnabled and not noSkillCheckEnabled then return end

        local gui, check = getActiveSkillCheckGui()
        if check and check.Visible and check.AbsoluteSize.X > 5 and check.AbsoluteSize.Y > 5 then
            -- If No Skill Check is enabled, cleanly hide visual elements via transparency and solve immediately
            if noSkillCheckEnabled and check:IsA("GuiObject") then
                applyStealthHider(check, gui)
                if not promptHandled and (tick() - lastSkillCheckSolvedTime > 0.10) then
                    promptHandled = true
                    promptHandledTick = os.clock()
                    lastSkillCheckSolvedTime = tick()
                    fireSkillCheckSuccessRemote()
                    triggerPerfectHit(check, gui, nil, 130)
                end
            end

            -- Safety: auto-reset if prompt remained open after 0.80s so subsequent skill checks re-trigger
            if promptHandled and (os.clock() - promptHandledTick > 0.80) then
                promptHandled = false
                promptOpenTick = os.clock()
            end

            if not promptHandled then
                if promptOpenTick == 0 then
                    promptOpenTick = os.clock()
                end

                local needle, targetZone, greatZone, candidates = evaluateSkillCheckFrame(check, rotHistory)

                -- Update rotHistory for dynamic needle motion detection
                if candidates then
                    for _, elem in ipairs(candidates) do
                        local rot = (elem:IsA("UIGradient") and elem.Rotation or elem.Rotation) % 360
                        rotHistory[elem] = rot
                    end
                end

                local targetRot = resolveTargetRotation(targetZone, greatZone, check)
                local elapsed = os.clock() - promptOpenTick

                -- Precision Great Zone timing logic:
                -- 1. If needle rotation is active, hit when needle arrives in Great Zone (distToZone <= 15 or distToZone >= 345, elapsed >= 0.12)
                -- 2. Fallback: standard physical arrival of Great Zone is between 0.28s and 0.40s
                local shouldHit = false

                if needle then
                    local curRot = (needle:IsA("UIGradient") and needle.Rotation or needle.Rotation) % 360
                    local distToZone = (targetRot - curRot + 360) % 360
                    if (distToZone <= 15 or distToZone >= 345) and elapsed >= 0.12 then
                        shouldHit = true
                    elseif elapsed >= 0.28 then
                        shouldHit = true
                    end
                elseif elapsed >= 0.28 then
                    shouldHit = true
                end

                if shouldHit and (tick() - lastSkillCheckSolvedTime > 0.18) then
                    promptHandled = true
                    promptHandledTick = os.clock()
                    lastSkillCheckSolvedTime = tick()
                    triggerPerfectHit(check, gui, needle, targetRot)
                end
            end
        else
            -- Prompt closed / finished: restore original visual transparency
            restoreCheckVisuals()

            if promptHandled or promptOpenTick > 0 then
                unlockCameraAndMovement()
            end
            promptOpenTick = 0
            promptHandled = false
            promptHandledTick = 0
            rotHistory = {}
        end
    end)
end

-- Background Camera & Movement Supervisor
task.spawn(function()
    while true do
        task.wait(0.35)
        pcall(function()
            if vdESPState and vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded() then
                return
            end
            local myChar = player.Character
            if myChar and myChar:IsDescendantOf(workspace) then
                -- Skip during round intro cutscene until RoundScriptsActive unlocks controls
                if myChar:GetAttribute("RoundScriptsActive") == false then
                    return
                end
                local isRep = myChar:GetAttribute("isRepairing") == true
                local isHeal = myChar:GetAttribute("isHealing") == true
                local isVault = myChar:GetAttribute("isVaulting") == true
                local isHook = isCharacterHooked(myChar)
                local isKnock = isCharacterKnocked(myChar)

                if not isHook and not isKnock then
                    if myChar:GetAttribute("overridelookscript") == true 
                        or myChar:GetAttribute("CamAnimLock") == true 
                        or myChar:GetAttribute("previewfreezelook") == true
                        or player:GetAttribute("overridelookscript") == true 
                        or player:GetAttribute("CamAnimLock") == true 
                        or player:GetAttribute("previewfreezelook") == true then
                        unlockCameraAndMovement()
                    end

                    -- Prevent camera stuck in Scriptable mode when character is active
                    local cam = workspace.CurrentCamera
                    if cam and cam.CameraType == Enum.CameraType.Scriptable and not isHook and not isKnock then
                        cam.CameraType = Enum.CameraType.Custom
                    end

                    -- Prevent AutoRotate stuck false outside of active repair
                    local hum = myChar:FindFirstChildOfClass("Humanoid")
                    if hum and not hum.AutoRotate and not isRep and not isHook and not isKnock then
                        hum.AutoRotate = true
                    end
                end
            end
        end)
    end
end)

-- Objectives & Skillcheck UI Toggles Configuration
local autoSkillcheckToggle = V_ObjectiveSection:Toggle({
    Title = "Automatic Perfect Skill Check",
    Description = "100% Autonomous Perfect/Great skillchecks: automatically hits Great on every generator/heal skillcheck.",
    Default = perfectSkillcheckEnabled,
    Callback = function(v)
        perfectSkillcheckEnabled = v
        autoSkillCheckEnabled = v
        if not v and not noSkillCheckEnabled then
            if skillcheckConn then
                pcall(function() skillcheckConn:Disconnect() end)
                skillcheckConn = nil
            end
            if skillcheckManualConn then
                pcall(function() skillcheckManualConn:Disconnect() end)
                skillcheckManualConn = nil
            end
            unlockCameraAndMovement()
            return
        end

        startSkillcheckWatcher()
    end
})

local noSkillcheckToggle = V_ObjectiveSection:Toggle({
    Title = "No Skill Check",
    Description = "Prevents skill check wheels from popping up on screen and automatically solves them invisibly.",
    Default = noSkillCheckEnabled,
    Callback = function(v)
        noSkillCheckEnabled = v
        if v then
            if not perfectSkillcheckEnabled then
                perfectSkillcheckEnabled = true
                autoSkillCheckEnabled = true
            end
            startSkillcheckWatcher()
        else
            restoreCheckVisuals()
            if not perfectSkillcheckEnabled then
                if skillcheckConn then
                    pcall(function() skillcheckConn:Disconnect() end)
                    skillcheckConn = nil
                end
                if skillcheckManualConn then
                    pcall(function() skillcheckManualConn:Disconnect() end)
                    skillcheckManualConn = nil
                end
            end
        end
    end
})

-- Auto-activate watchers and remote interception hooks on script initialization
hookSkillCheckRemotes()
if perfectSkillcheckEnabled or noSkillCheckEnabled then
    startSkillcheckWatcher()
end
end

local function resolveGeneratorInstance(point, fallbackModel)
    if vdESPState and vdESPState.resolveGeneratorInstance then
        return vdESPState.resolveGeneratorInstance(point, fallbackModel)
    end
    return fallbackModel or (point and point.Parent)
end


-- ============================================================
-- 4. AUTO REPAIR GENERATOR (AUTO SEARCH, SAFE FAR TRAVEL & RETRY LOGIC)
-- ============================================================
autoRepairEnabled = false
local currentRepairPoint = nil
local repairSafeDistance = 25
local travelMode = "Safe Teleport"
local safeTeleportStep = 3.5
local isTraveling = false
-- Resolves the true Generator Model from any point or child part
local function getGeneratorModel(part)
    if not part then return nil end
    local curr = part.Parent
    while curr and curr ~= workspace do
        if curr:IsA("Model") and (curr.Name:lower():find("gen") or curr:FindFirstChild("GeneratorBody") or curr:GetAttribute("RepairProgress") ~= nil or curr:GetAttribute("Progress") ~= nil) then
            return curr
        end
        curr = curr.Parent
    end
    return part:FindFirstAncestorOfClass("Model") or part.Parent
end

-- Comprehensive generator completion validator for Violence District
local function isGeneratorCompleted(point)
    if not point or not point.Parent then return true end
    local CollectionService = game:GetService("CollectionService")
    local genModel = getGeneratorModel(point) or point.Parent

    -- Check session completed blacklist
    if completedGenerators[point] or (genModel and completedGenerators[genModel]) then
        return true, 100
    end

    -- 1. Check CollectionService Tags (Official Violence District: "Blocked" tag marks finished generator)
    if CollectionService:HasTag(point, "Blocked") or CollectionService:HasTag(point, "Repaired") or CollectionService:HasTag(point, "Completed") then
        return true, 100
    end
    if genModel and (CollectionService:HasTag(genModel, "Blocked") or CollectionService:HasTag(genModel, "Repaired") or CollectionService:HasTag(genModel, "Completed")) then
        return true, 100
    end
    if point.Parent and CollectionService:HasTag(point.Parent, "Blocked") then
        return true, 100
    end

    -- 2. Check Violence District "RepairProgress" attribute (0 to 100)
    local rawProgress = (genModel and genModel:GetAttribute("RepairProgress"))
        or (point.Parent and point.Parent:GetAttribute("RepairProgress"))
        or point:GetAttribute("RepairProgress")
        or (genModel and genModel:GetAttribute("Progress"))
        or (point.Parent and point.Parent:GetAttribute("Progress"))
        or point:GetAttribute("Progress")

    if rawProgress and tonumber(rawProgress) then
        local pVal = tonumber(rawProgress)
        if pVal >= 99.5 then
            return true, 100
        else
            return false, pVal
        end
    end

    -- 3. Check Boolean completion attributes
    local boolAttrs = {"Completed", "completed", "Repaired", "repaired", "Fixed", "fixed", "Blocked", "Done", "done"}
    for _, attr in ipairs(boolAttrs) do
        if (genModel and genModel:GetAttribute(attr) == true)
            or (point.Parent and point.Parent:GetAttribute(attr) == true)
            or (point:GetAttribute(attr) == true) then
            return true, 100
        end
    end

    -- 4. Check NumberValue or BoolValue children
    for _, obj in ipairs({genModel, point.Parent, point}) do
        if obj then
            local rpVal = obj:FindFirstChild("RepairProgress") or obj:FindFirstChild("Progress")
            if rpVal and (rpVal:IsA("NumberValue") or rpVal:IsA("IntValue")) then
                if rpVal.Value >= 99.5 then
                    return true, 100
                else
                    return false, rpVal.Value
                end
            end
            local compVal = obj:FindFirstChild("Completed") or obj:FindFirstChild("Repaired") or obj:FindFirstChild("Fixed")
            if compVal and compVal:IsA("BoolValue") and compVal.Value == true then
                return true, 100
            end
        end
    end

    return false, 0
end

-- Finds the next unfinished generator, actively avoiding generators near the Killer
-- Finds the next unfinished generator, actively avoiding generators near the Killer
local function findNextUnfinishedGenerator(killer)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return nil end

    local CollectionService = game:GetService("CollectionService")
    local candidatePoints = {}
    local processedGenerators = {}

    local function addPoint(pt)
        if pt:IsA("BasePart") and not pt:IsDescendantOf(myChar) then
            local genModel = getGeneratorModel(pt) or pt.Parent
            if not processedGenerators[genModel] then
                local isCompleted = isGeneratorCompleted(pt)
                if not isCompleted then
                    table.insert(candidatePoints, pt)
                    processedGenerators[genModel] = true
                end
            end
        end
    end

    -- 1. Check CollectionService "GeneratorPoint"
    pcall(function()
        for _, point in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
            addPoint(point)
        end
    end)

    -- 2. Fallback check for parts named RepairPoint / GeneratorPoint in Workspace
    if #candidatePoints == 0 then
        for _, obj in ipairs(workspace:GetDescendants()) do
            if obj:IsA("BasePart") and (obj.Name == "RepairPoint" or obj.Name == "GeneratorPoint") then
                addPoint(obj)
            end
        end
    end

    if #candidatePoints == 0 then return nil, math.huge end

    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
    local isThreatened = kHrp and ((myHrp.Position - kHrp.Position).Magnitude < (repairSafeDistance + 5))

    -- High-Intelligence Killer Avoidance & Safe Generator Selection
    if kHrp then
        local safeCandidates = {}
        -- Absolute minimum safe distance: at least 60 studs away from Killer
        local minSafeDistance = math.max(repairSafeDistance + 25, 60)

        for _, pt in ipairs(candidatePoints) do
            local kDist = (kHrp.Position - pt.Position).Magnitude
            local myDist = (myHrp.Position - pt.Position).Magnitude

            -- Strictly only consider generator safe if Killer is sufficiently far away
            if kDist >= minSafeDistance then
                table.insert(safeCandidates, { point = pt, myDist = myDist, kDist = kDist })
            end
        end

        if #safeCandidates > 0 then
            -- Sort safe candidates: balance safety from Killer (high kDist) with proximity to player (low myDist)
            table.sort(safeCandidates, function(a, b)
                if isThreatened then
                    -- When in immediate danger, pick the one furthest from Killer
                    return a.kDist > b.kDist
                else
                    local scoreA = (a.kDist * 2.0) - a.myDist
                    local scoreB = (b.kDist * 2.0) - b.myDist
                    return scoreA > scoreB
                end
            end)
            return safeCandidates[1].point, safeCandidates[1].myDist
        else
            -- If all unfinished generators are within minimum safe range of Killer,
            -- choose the generator that is the ABSOLUTE FURTHEST from the Killer on the map
            local furthestPt = nil
            local maxKDist = -1
            for _, pt in ipairs(candidatePoints) do
                local kDist = (kHrp.Position - pt.Position).Magnitude
                if kDist > maxKDist then
                    maxKDist = kDist
                    furthestPt = pt
                end
            end
            if furthestPt then
                return furthestPt, (myHrp.Position - furthestPt.Position).Magnitude
            end
        end
    end

    -- No killer detected: choose closest unfinished generator
    local bestPoint = nil
    local bestDist = math.huge
    for _, pt in ipairs(candidatePoints) do
        local dist = (myHrp.Position - pt.Position).Magnitude
        if dist < bestDist then
            bestDist = dist
            bestPoint = pt
        end
    end

    return bestPoint, bestDist
end

-- ============================================================
-- SMART PATHFINDING, WALL & COLLISION DETECTION (FOR SURVIVORS & KILLER)
-- ============================================================
local PathfindingService = game:GetService("PathfindingService")

-- Hooked Survivor Detection & Priority Rescue Engine
-- (Note: isCharacterHooked and isCharacterKnocked are anchored in Core Entity Engine)

local function isTeammateRescuable(plr)
    if not plr or plr == player then return false end
    local char = plr.Character
    if not char or not char.Parent then return false end
    if not isCharacterSurvivor(char, plr) then return false end
    if isCharacterKiller(char, plr) then return false end
    local hrp = char:FindFirstChild("HumanoidRootPart")
    local hum = char:FindFirstChildOfClass("Humanoid")
    if not hrp or not hum or hum.Health <= 0 then return false end

    -- Exclude players in Lobby or Spectator mode
    if isEntityInLobbyOrSpectating(char, plr) then
        return false
    end

    return isCharacterHooked(char) or isCharacterKnocked(char)
end

local function findUnhookPointForTeammate(teammateChar)
    if not teammateChar then return nil end
    local hrp = teammateChar:FindFirstChild("HumanoidRootPart")
    if not hrp then return nil end

    local CS = game:GetService("CollectionService")
    local nearestPoint = nil
    local minDist = 16

    -- 1. Direct Weld / WeldConstraint binding hooked survivor to HookPoint / Hook Model
    for _, inst in ipairs(teammateChar:GetDescendants()) do
        if inst:IsA("Weld") or inst:IsA("WeldConstraint") or inst:IsA("Motor6D") then
            local other = (inst.Part0 and not inst.Part0:IsDescendantOf(teammateChar)) and inst.Part0
                or ((inst.Part1 and not inst.Part1:IsDescendantOf(teammateChar)) and inst.Part1)
            if other and other:IsA("BasePart") then
                local m = other:FindFirstAncestorOfClass("Model")
                if (other.Name:lower():find("hook")) or (m and (m.Name:lower():find("hook") or (m.Parent and m.Parent.Name:lower() == "hooks"))) then
                    return other
                end
            end
        end
    end

    -- 2. Check CollectionService tagged UnhookPoint / HookPoint
    if CS then
        for _, tagName in ipairs({ "UnhookPoint", "HookPoint" }) do
            for _, pt in ipairs(CS:GetTagged(tagName)) do
                if pt:IsA("BasePart") and not pt:FindFirstAncestor("Lobby") then
                    local d = (pt.Position - hrp.Position).Magnitude
                    if d < minDist then
                        minDist = d
                        nearestPoint = pt
                    end
                end
            end
        end
    end
    if nearestPoint then return nearestPoint end

    -- 3. Check Hooks folders directly
    local mapFolder = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
    local hooksFolder = (mapFolder and (mapFolder:FindFirstChild("Hooks") or mapFolder:FindFirstChild("hooks")))
        or workspace:FindFirstChild("Hooks") or workspace:FindFirstChild("hooks")
    if hooksFolder then
        for _, obj in ipairs(hooksFolder:GetDescendants()) do
            if obj:IsA("BasePart") then
                local low = obj.Name:lower()
                if low == "unhookpoint" or low == "hookpoint" or low:find("unhook") or low == "hitbox" then
                    local d = (obj.Position - hrp.Position).Magnitude
                    if d < minDist then
                        minDist = d
                        nearestPoint = obj
                    end
                end
            end
        end
    end
    if nearestPoint then return nearestPoint end

    -- 4. Workspace fallback
    for _, obj in ipairs(workspace:GetDescendants()) do
        if obj:IsA("BasePart") and not obj:FindFirstAncestor("Lobby") then
            local low = obj.Name:lower()
            if obj.Name == "UnhookPoint" or obj.Name == "HookPoint" or low:find("unhook") then
                local d = (obj.Position - hrp.Position).Magnitude
                if d < minDist then
                    minDist = d
                    nearestPoint = obj
                end
            end
        end
    end

    return nearestPoint or hrp
end

local function findNearestRescuableTeammate()
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return nil, nil, math.huge, nil end

    local nearestChar, nearestPlr = nil, nil
    local shortestDist = math.huge
    local rescueType = nil -- "hooked" or "knocked"

    -- Priority 1: Hooked teammates
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and isTeammateRescuable(plr) and isCharacterHooked(plr.Character) then
            local dist = (myHrp.Position - plr.Character.HumanoidRootPart.Position).Magnitude
            if dist < shortestDist then
                shortestDist = dist
                nearestChar = plr.Character
                nearestPlr = plr
                rescueType = "hooked"
            end
        end
    end

    if nearestChar then
        return nearestChar, nearestPlr, shortestDist, rescueType
    end

    -- Priority 2: Knocked teammates needing revival/heal
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and isTeammateRescuable(plr) and isCharacterKnocked(plr.Character) then
            local dist = (myHrp.Position - plr.Character.HumanoidRootPart.Position).Magnitude
            if dist < shortestDist then
                shortestDist = dist
                nearestChar = plr.Character
                nearestPlr = plr
                rescueType = "knocked"
            end
        end
    end

    return nearestChar, nearestPlr, shortestDist, rescueType
end

local function findNearestHookedTeammate()
    local c, p, d, t = findNearestRescuableTeammate()
    return c, p, d
end

local function hasTeammatesNeedingRescue()
    if not autoSaveEnabled then return false end
    local char = findNearestRescuableTeammate()
    return char ~= nil
end

local hasHookedTeammates = hasTeammatesNeedingRescue

checkWallCollision = function(fromPos, toPos, ignoreModel)
    local raycastParams = RaycastParams.new()
    raycastParams.FilterType = Enum.RaycastFilterType.Exclude
    local filterList = {}
    if ignoreModel then
        table.insert(filterList, ignoreModel)
    end
    if player.Character then
        table.insert(filterList, player.Character)
    end
    raycastParams.FilterDescendantsInstances = filterList
    raycastParams.IgnoreWater = true

    -- Raycast at waist height (+1.2 studs) to avoid floor/terrain collisions
    local rayOrigin = fromPos + Vector3.new(0, 1.2, 0)
    local rayTarget = toPos + Vector3.new(0, 1.2, 0)
    local rayDir = rayTarget - rayOrigin

    if rayDir.Magnitude < 0.05 then return false end

    local hit = workspace:Raycast(rayOrigin, rayDir, raycastParams)
    if hit and hit.Instance and hit.Instance.CanCollide then
        if hit.Instance.Transparency < 0.95 and not hit.Instance:IsA("Terrain") then
            return true, hit.Instance, hit.Position, hit.Normal
        end
    end
    return false
end

-- Calculates clear standing coordinates beside a target to prevent clipping/physics pushback
local function getSafeInteractPosition(targetPart, customPos)
    local targetPos = customPos or (targetPart and targetPart.Position) or Vector3.zero
    local parentModel = (targetPart and targetPart:FindFirstAncestorOfClass("Model")) or (targetPart and targetPart.Parent)

    -- 6 radial test positions (radius 2.8 studs) around target
    local offsets = {
        Vector3.new(2.8, 0, 0),
        Vector3.new(-2.8, 0, 0),
        Vector3.new(0, 0, 2.8),
        Vector3.new(0, 0, -2.8),
        Vector3.new(2.0, 0, 2.0),
        Vector3.new(-2.0, 0, -2.0)
    }

    if targetPart and targetPart:IsA("BasePart") then
        local look = targetPart.CFrame.LookVector * 2.8
        local right = targetPart.CFrame.RightVector * 2.8
        table.insert(offsets, 1, look)
        table.insert(offsets, 2, -look)
        table.insert(offsets, 3, right)
        table.insert(offsets, 4, -right)
    end

    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    local fList = { player.Character }
    if parentModel then table.insert(fList, parentModel) end
    if targetPart then table.insert(fList, targetPart) end
    rayParams.FilterDescendantsInstances = fList

    for _, off in ipairs(offsets) do
        local testPos = targetPos + off
        -- Raycast down to find ground level
        local groundRay = workspace:Raycast(testPos + Vector3.new(0, 3, 0), Vector3.new(0, -7, 0), rayParams)
        if groundRay and groundRay.Position then
            local floorPos = groundRay.Position + Vector3.new(0, 2.0, 0)
            local hasWall = checkWallCollision(targetPos, floorPos, parentModel)
            if not hasWall then
                return floorPos
            end
        end
    end

    return targetPos + Vector3.new(0, 1.2, 0)
end

local function hasCeilingAbove(pos, checkHeight, ignoreChar)
    local height = checkHeight or 24
    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    local filter = {}
    if ignoreChar then table.insert(filter, ignoreChar) end
    if player.Character then table.insert(filter, player.Character) end
    rayParams.FilterDescendantsInstances = filter
    rayParams.IgnoreWater = true

    local rayOrigin = pos + Vector3.new(0, 1.5, 0)
    local rayDir = Vector3.new(0, height, 0)
    local hit = workspace:Raycast(rayOrigin, rayDir, rayParams)
    if hit and hit.Instance and hit.Instance.CanCollide and hit.Instance.Transparency < 0.95 and not hit.Instance:IsA("Terrain") then
        return true, hit.Position.Y
    end
    return false, nil
end

-- Measures the vertical height of a wall obstacle ahead to determine if it can be flown over
local function getWallObstacleHeight(hitPos, hitNormal, maxCheckHeight)
    local maxHeight = maxCheckHeight or 18
    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    local filterList = {}
    if player.Character then table.insert(filterList, player.Character) end
    rayParams.FilterDescendantsInstances = filterList
    rayParams.IgnoreWater = true

    local normal = hitNormal or Vector3.new(0, 0, 1)
    for h = 2, maxHeight, 1.5 do
        local testOrigin = hitPos + Vector3.new(0, h, 0) + normal * 0.8
        local testDir = -normal * 2.2
        local hit = workspace:Raycast(testOrigin, testDir, rayParams)
        if not hit then
            return h, hitPos.Y + h
        end
    end
    return nil, nil
end

-- Active travel noclip manager: Directly bypasses the game's resolveBodyStep & worldSafe anti-noclip blockcast
local travelNoClipConn = nil
startTravelNoClip = function()
    local char = player.Character
    if char then
        pcall(function()
            -- Verified bypass attributes from the dump.lua (lines 29208 & 32043)
            char:SetAttribute("BypassNoclipAntiCheat", true)
            char:SetAttribute("donttrack", true)
            char:SetAttribute("NetTraversalUntil", 999999999)
            if char:GetAttribute("AC_ServerAnchor") ~= nil then
                char:SetAttribute("AC_ServerAnchor", nil)
            end
        end)
    end
    if travelNoClipConn then return end
    travelNoClipConn = RunService.Stepped:Connect(function()
        -- v1.50: this connection walks the WHOLE character tree and rewrites CanCollide
        -- on every BasePart EVERY FRAME. If the travel code ever throws between
        -- startTravelNoClip() and stopTravelNoClip() the connection is leaked and the
        -- sweep runs forever at 60 Hz - and the character can never collide again
        -- (it falls through the map). It now stops with the script.
        if not scriptRunning then
            if stopTravelNoClip then stopTravelNoClip() end
            return
        end
        local c = player.Character
        if c then
            pcall(function()
                c:SetAttribute("BypassNoclipAntiCheat", true)
                c:SetAttribute("donttrack", true)
                c:SetAttribute("NetTraversalUntil", 999999999)
                if c:GetAttribute("AC_ServerAnchor") ~= nil then
                    c:SetAttribute("AC_ServerAnchor", nil)
                end
            end)
            for _, part in ipairs(c:GetDescendants()) do
                if part:IsA("BasePart") and part.CanCollide then
                    part.CanCollide = false
                end
            end
        end
    end)
end

stopTravelNoClip = function()
    if travelNoClipConn then
        pcall(function() travelNoClipConn:Disconnect() end)
        travelNoClipConn = nil
    end
    local char = player.Character
    if char then
        if not noClipEnabled then
            pcall(function()
                char:SetAttribute("BypassNoclipAntiCheat", false)
                char:SetAttribute("donttrack", false)
                char:SetAttribute("NetTraversalUntil", nil)
                if char:GetAttribute("AC_ServerAnchor") ~= nil then
                    char:SetAttribute("AC_ServerAnchor", nil)
                end
            end)
            for _, part in ipairs(char:GetDescendants()) do
                if part:IsA("BasePart") and part.Name ~= "HumanoidRootPart" then
                    part.CanCollide = true
                end
            end
        else
            -- Maintain bypass attributes while user has global NoClip toggle ON
            pcall(function()
                char:SetAttribute("BypassNoclipAntiCheat", true)
                char:SetAttribute("donttrack", true)
                if char:GetAttribute("AC_ServerAnchor") ~= nil then
                    char:SetAttribute("AC_ServerAnchor", nil)
                end
            end)
        end
    end
end

-- High-intelligence path calculator with doorway sizing, Killer danger-zone avoidance, and 3D Flying support
computeSmartWaypoints = function(startPos, endPos, targetPart, avoidKillerPos, killerSafeDist)
    local hasWallDirect, hitPart, hitPos, hitNormal = checkWallCollision(startPos, endPos, player.Character)

    -- If no wall is blocking direct line of sight, return direct path
    if not hasWallDirect then
        return { { Position = startPos }, { Position = endPos } }, "direct"
    end

    -- 1. Check if we can Fly over obstacles (if there is NO ceiling above)
    local hasCeilStart, ceilStartY = hasCeilingAbove(startPos, 22, player.Character)
    local hasCeilEnd, ceilEndY = hasCeilingAbove(endPos, 22, player.Character)
    local midPos = (startPos + endPos) * 0.5
    local hasCeilMid, ceilMidY = hasCeilingAbove(midPos, 22, player.Character)

    if not hasCeilStart and not hasCeilEnd and not hasCeilMid then
        -- Sky is completely open! Fly up and over the obstacles obstacle-free!
        local flyAltitude = math.max(startPos.Y, endPos.Y) + 14
        local airStart = Vector3.new(startPos.X, flyAltitude, startPos.Z)
        local airEnd = Vector3.new(endPos.X, flyAltitude, endPos.Z)
        return {
            { Position = startPos },
            { Position = airStart },
            { Position = airEnd },
            { Position = endPos }
        }, "flying"
    end

    -- 2. Try NavMesh PathfindingService (for indoor / under-ceiling areas)
    local path = PathfindingService:CreatePath({
        AgentRadius = 1.6,
        AgentHeight = 4.8,
        AgentCanJump = true,
        AgentCanClimb = false,
        WaypointSpacing = 2.5,
        Costs = {
            Water = 100
        }
    })

    local success = pcall(function()
        path:ComputeAsync(startPos, endPos)
    end)

    if success and path.Status == Enum.PathStatus.Success then
        local rawWaypoints = path:GetWaypoints()
        if rawWaypoints and #rawWaypoints > 0 then
            if avoidKillerPos and killerSafeDist then
                for _, wp in ipairs(rawWaypoints) do
                    local distToKiller = (wp.Position - avoidKillerPos).Magnitude
                    if distToKiller < (killerSafeDist + 4) then
                        return nil, "killer_near_path"
                    end
                end
            end
            return rawWaypoints, "pathfinding"
        end
    end

    -- 3. Smart Tangent Detour around wall (when under ceiling or navmesh fails)
    local normal = hitNormal or (startPos - hitPos).Unit
    local tangent = Vector3.new(-normal.Z, 0, normal.X).Unit
    for d = 3, 14, 3 do
        local cand1 = hitPos + tangent * d + normal * 2.0
        local cand2 = hitPos - tangent * d + normal * 2.0
        if not checkWallCollision(startPos, cand1, player.Character) and not checkWallCollision(cand1, endPos, player.Character) then
            return { { Position = startPos }, { Position = cand1 }, { Position = endPos } }, "detour"
        elseif not checkWallCollision(startPos, cand2, player.Character) and not checkWallCollision(cand2, endPos, player.Character) then
            return { { Position = startPos }, { Position = cand2 }, { Position = endPos } }, "detour"
        end
    end

    -- 4. If partial ceiling allows, low fly-hop (hop over low obstacles up to ceiling)
    if ceilStartY and (ceilStartY - startPos.Y) >= 8 then
        local hopY = math.min(startPos.Y + 6, ceilStartY - 2)
        local hopStart = Vector3.new(startPos.X, hopY, startPos.Z)
        local hopEnd = Vector3.new(endPos.X, hopY, endPos.Z)
        if not checkWallCollision(hopStart, hopEnd, player.Character) then
            return {
                { Position = startPos },
                { Position = hopStart },
                { Position = hopEnd },
                { Position = endPos }
            }, "flying"
        end
    end

    return { { Position = startPos }, { Position = endPos } }, "fallback"
end

local function travelToPoint(targetPartOrPos, stopReach, activeCheck, avoidKiller, customSafeDist, specificTravelMode)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
    if not myHrp or not targetPartOrPos then return false end

    -- Resolve target position & target part
    local targetPos
    local targetPart = nil
    if typeof(targetPartOrPos) == "Vector3" then
        targetPos = targetPartOrPos
    elseif targetPartOrPos:IsA("BasePart") then
        targetPart = targetPartOrPos
        targetPos = targetPartOrPos.Position
    elseif targetPartOrPos:IsA("Model") then
        targetPart = targetPartOrPos.PrimaryPart or targetPartOrPos:FindFirstChild("HumanoidRootPart") or targetPartOrPos:FindFirstChildWhichIsA("BasePart")
        targetPos = targetPart and targetPart.Position or targetPartOrPos:GetPivot().Position
    else
        return false
    end

    local reach = stopReach or 4.5
    local dist = (myHrp.Position - targetPos).Magnitude
    if dist <= reach then return true end

    local checkActive = activeCheck or function()
        return scriptRunning
    end
    local shouldAvoidKiller = (avoidKiller ~= false)
    local safeDist = customSafeDist or repairSafeDistance or 25
    local activeMode = specificTravelMode or travelMode
    if activeMode ~= "Instant Teleport" and activeMode ~= "Run Normally" then
        activeMode = "Safe Teleport"
    end

    isTraveling = true

    -- 1. SMART INSTANT TELEPORT (MICRO-BURST & ANTI-SETBACK WITH VERIFIED DUMP BYPASSES)
    if activeMode == "Instant Teleport" then
        startTravelNoClip()
        local safeStandPos = getSafeInteractPosition(targetPart, targetPos)

        -- Precise ground raycast alignment to eliminate floor mesh clipping
        local groundRayParams = RaycastParams.new()
        groundRayParams.FilterType = Enum.RaycastFilterType.Exclude
        groundRayParams.FilterDescendantsInstances = { player.Character }
        groundRayParams.IgnoreWater = true
        local groundHit = workspace:Raycast(safeStandPos + Vector3.new(0, 5, 0), Vector3.new(0, -14, 0), groundRayParams)
        if groundHit and groundHit.Position then
            safeStandPos = groundHit.Position + Vector3.new(0, 1.8, 0)
        end

        local fromPos = myHrp.Position
        local totalDist = (safeStandPos - fromPos).Magnitude

        -- Rapid micro-burst over 3-5 frames (0.02s) with dump bypass attributes active
        local burstSteps = math.clamp(math.ceil(totalDist / 14), 2, 6)
        for s = 1, burstSteps do
            if not checkActive() or not scriptRunning then break end
            local frac = s / burstSteps
            local stepPos = fromPos:Lerp(safeStandPos, frac)

            pcall(function()
                myChar:SetAttribute("BypassNoclipAntiCheat", true)
                myChar:SetAttribute("donttrack", true)
                myChar:SetAttribute("NetTraversalUntil", 999999999)
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                myHrp.CFrame = CFrame.lookAt(stepPos, targetPos)
            end)
            task.wait(0.008)
        end

        -- Final lock & settling at target position
        pcall(function()
            myHrp.CFrame = CFrame.lookAt(safeStandPos, targetPos)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
        end)
        task.wait(0.03)

        local realDist = (myHrp.Position - targetPos).Magnitude
        local success = realDist <= (reach + 2.0)

        if not success then
            pcall(function()
                myHrp.CFrame = CFrame.lookAt(safeStandPos, targetPos)
                myHrp.AssemblyLinearVelocity = Vector3.zero
            end)
            task.wait(0.03)
            success = (myHrp.Position - targetPos).Magnitude <= (reach + 2.5)
        end

        stopTravelNoClip()
        isTraveling = false
        return success

    -- 2. HIGH-SPEED SMOOTH SAFE TELEPORT (DIRECT LINE-OF-SIGHT THROUGH ALL WALLS, 0% SNAP-BACK)
    elseif activeMode == "Safe Teleport" then
        startTravelNoClip()
        local step = math.clamp(safeTeleportStep or 3.5, 1.0, 6.0)
        local safeEndPos = getSafeInteractPosition(targetPart, targetPos)

        local fromPos = myHrp.Position
        local toDest = (safeEndPos - fromPos)
        local totalDist = toDest.Magnitude

        if totalDist <= reach then
            stopTravelNoClip()
            isTraveling = false
            return true
        end

        local dir = (totalDist > 0.001) and toDest.Unit or Vector3.new(0, 0, 1)
        local numSteps = math.max(1, math.ceil(totalDist / step))

        for s = 1, numSteps do
            if not checkActive() or not scriptRunning then break end

            -- Real-time Killer proximity guard
            if shouldAvoidKiller then
                local curK = getKiller()
                if curK and curK:FindFirstChild("HumanoidRootPart") then
                    local curKDist = (myHrp.Position - curK.HumanoidRootPart.Position).Magnitude
                    if curKDist < safeDist then
                        stopTravelNoClip()
                        if hum then pcall(function() hum:Move(Vector3.zero) end) end
                        isTraveling = false
                        return false -- Safely abort & reroute away from Killer
                    end
                end
            end

            -- Target completion check (e.g. generator finished while traveling)
            if targetPart and isGeneratorCompleted and isGeneratorCompleted(targetPart) then
                stopTravelNoClip()
                if hum then pcall(function() hum:Move(Vector3.zero) end) end
                isTraveling = false
                return false
            end

            local frac = math.min(1.0, s / numSteps)
            -- Direct smooth interpolation in 3D space straight through all walls & obstacles
            local nextPos = fromPos:Lerp(safeEndPos, frac)

            -- Keep character facing forward along travel direction with zero velocities
            myHrp.CFrame = CFrame.lookAt(nextPos, nextPos + dir)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero

            -- High-speed smooth step: ~0.015s per step (glides ~230 studs/sec directly through walls)
            task.wait(0.015)

            if (myHrp.Position - targetPos).Magnitude <= reach then
                break
            end
        end

        -- Final Ground Surface Alignment: Raycast only upon arrival at target point
        pcall(function()
            local groundRayParams = RaycastParams.new()
            groundRayParams.FilterType = Enum.RaycastFilterType.Exclude
            groundRayParams.FilterDescendantsInstances = { player.Character }
            groundRayParams.IgnoreWater = true
            local groundHit = workspace:Raycast(safeEndPos + Vector3.new(0, 4, 0), Vector3.new(0, -12, 0), groundRayParams)
            local finalPos = safeEndPos
            if groundHit and groundHit.Position then
                finalPos = groundHit.Position + Vector3.new(0, 1.8, 0)
            end
            myHrp.CFrame = CFrame.lookAt(finalPos, targetPos)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
        end)
        task.wait(0.03)

        stopTravelNoClip()
        if hum then pcall(function() hum:Move(Vector3.zero) end) end
        isTraveling = false
        return (myHrp.Position - targetPos).Magnitude <= (reach + 1.8)

    -- 3. SMART RUN NORMALLY (PATHFINDING WITH WALL & STUCK WATCHDOG)
    elseif activeMode == "Run Normally" then
        local killer = getKiller()
        local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
        local avoidKPos = (shouldAvoidKiller and kHrp) and kHrp.Position or nil

        local safeEndPos = getSafeInteractPosition(targetPart, targetPos)
        local waypoints, status = computeSmartWaypoints(myHrp.Position, safeEndPos, targetPart, avoidKPos, safeDist)

        if not waypoints or #waypoints == 0 then
            isTraveling = false
            return false
        end

        pcall(function() myChar:SetAttribute("Sprinting", true) end)

        for wpIdx, wp in ipairs(waypoints) do
            if not checkActive() or not scriptRunning then break end

            -- Real-time Killer check
            if shouldAvoidKiller then
                local curK = getKiller()
                if curK and curK:FindFirstChild("HumanoidRootPart") then
                    local curKDist = (myHrp.Position - curK.HumanoidRootPart.Position).Magnitude
                    if curKDist < safeDist then
                        if hum then hum:MoveTo(myHrp.Position) end
                        isTraveling = false
                        return false
                    end
                end
            end

            if (myHrp.Position - targetPos).Magnitude <= reach then
                break
            end

            if targetPart and isGeneratorCompleted and isGeneratorCompleted(targetPart) then
                if hum then hum:MoveTo(myHrp.Position) end
                isTraveling = false
                return false
            end

            if wp.Action == Enum.PathWaypointAction.Jump and hum then
                hum.Jump = true
            end

            if hum then
                hum:MoveTo(wp.Position)

                local wpStartTime = tick()
                local lastPos = myHrp.Position
                local lastCheckTime = tick()
                local stuckCounter = 0

                while checkActive() and scriptRunning and (myHrp.Position - wp.Position).Magnitude > 2.8 and (tick() - wpStartTime) < 3.5 do
                    if (tick() - lastCheckTime) >= 0.15 then
                        local distMoved = (myHrp.Position - lastPos).Magnitude
                        lastPos = myHrp.Position
                        lastCheckTime = tick()

                        if distMoved < 0.25 then
                            stuckCounter = stuckCounter + 1
                            if stuckCounter >= 2 then
                                hum.Jump = true
                                local hasWall, _, hitPos, hitNormal = checkWallCollision(myHrp.Position, wp.Position, myChar)
                                if hasWall and hitNormal then
                                    local sideDeflect = Vector3.new(-hitNormal.Z, 0, hitNormal.X).Unit * 3.0
                                    hum:MoveTo(myHrp.Position + sideDeflect)
                                    task.wait(0.18)
                                end
                                hum:MoveTo(wp.Position)
                                stuckCounter = 0
                            end
                        else
                            stuckCounter = 0
                        end
                    end
                    task.wait(0.04)
                end
            end
        end

        if hum then hum:MoveTo(myHrp.Position) end
        pcall(function() myChar:SetAttribute("Sprinting", false) end)
        isTraveling = false
        return (myHrp.Position - targetPos).Magnitude <= (reach + 2.5)
    end

    isTraveling = false
    return false
end

V_ObjectiveSection:Dropdown({
    Title = "Generator Travel Mode",
    Description = "Method used to travel to nearby generators (Safe Teleport, Instant, or Normal Run)",
    Values = { "Safe Teleport", "Instant Teleport", "Run Normally" },
    Value = "Safe Teleport",
    Callback = function(v)
        travelMode = v
    end
})

V_ObjectiveSection:Slider({
    Title = "Safe Teleport Step",
    Description = "Step distance for Safe Teleport (1.0 - 6.0 studs per step for smooth through-wall travel)",
    Step = 0.5,
    Value = {
        Min = 1.0,
        Max = 6.0,
        Default = 3.5,
    },
    Callback = function(val)
        safeTeleportStep = tonumber(val) or 3.5
        if vdESPState then vdESPState.safeTeleportStep = safeTeleportStep end
    end
})

V_ObjectiveSection:Slider({
    Title = "Proximity Safe Guard",
    Description = "Cancel repair/travel if Killer is within this distance (studs)",
    Step = 1,
    Value = {
        Min = 25,
        Max = 200,
        Default = 25,
    },
    Callback = function(val)
        repairSafeDistance = tonumber(val) or 25
    end
})

V_ObjectiveSection:Toggle({
    Title = "Auto Repair Generator",
    Description = "Auto searches, travels to, and repairs generators with live fix detection",
    Default = false,
    Callback = function(v)
        autoRepairEnabled = v
        repairSession = repairSession + 1
        local thisSession = repairSession
        local remotes = getVDRemotes()

        if not v then
            -- Immediately cancel any ongoing repair on server & clear local state
            if currentRepairPoint and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                pcall(function()
                    remotes.Generator.RepairEvent:FireServer(currentRepairPoint, false, nil, HttpService:GenerateGUID(false), player.Character)
                end)
            end
            currentRepairPoint = nil
            pcall(function()
                if player.Character then
                    player.Character:SetAttribute("isRepairing", false)
                end
            end)
            return
        end

        completedGenerators = {}

        local function checkRepairActive()
            return autoRepairEnabled and (repairSession == thisSession) and scriptRunning
        end

        -- 1. High-frequency independent Proximity Safe Guard thread (runs every 0.12s)
        task.spawn(function()
            while checkRepairActive() do
                pcall(function()
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if myHrp then
                        local killer = getKiller()
                        if killer and killer:FindFirstChild("HumanoidRootPart") then
                            local kDist = (myHrp.Position - killer.HumanoidRootPart.Position).Magnitude
                            if kDist < repairSafeDistance then
                                if currentRepairPoint then
                                    if remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                                        remotes.Generator.RepairEvent:FireServer(currentRepairPoint, false, nil, HttpService:GenerateGUID(false), myChar)
                                    end
                                    currentRepairPoint = nil
                                end
                            end
                        end
                    end
                end)
                task.wait(0.12)
            end
        end)

        -- 2. Main Auto Repair execution loop
        task.spawn(function()
            while checkRepairActive() do
                pcall(function()
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if not myHrp then task.wait(0.5) return end

                    -- PRIORITY CHECK: SAVE TEAMMATE > FIX GENERATOR
                    if autoSaveEnabled and hasHookedTeammates() then
                        if currentRepairPoint and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                            pcall(function()
                                remotes.Generator.RepairEvent:FireServer(currentRepairPoint, false, nil, HttpService:GenerateGUID(false), myChar)
                            end)
                            currentRepairPoint = nil
                        end
                        task.wait(0.5)
                        return
                    end

                    local killer = getKiller()

                    -- If Killer is nearby, IMMEDIATELY find and travel to a far, safe generator!
                    if killer and killer:FindFirstChild("HumanoidRootPart") then
                        local killerDist = (myHrp.Position - killer.HumanoidRootPart.Position).Magnitude
                        if killerDist < repairSafeDistance then
                            if currentRepairPoint and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                                remotes.Generator.RepairEvent:FireServer(currentRepairPoint, false, nil, HttpService:GenerateGUID(false), myChar)
                                currentRepairPoint = nil
                            end

                            -- Find safe generator far away from the killer
                            local safeTarget, safeDist = findNextUnfinishedGenerator(killer)
                            if safeTarget and checkRepairActive() then
                                travelToPoint(safeTarget, nil, checkRepairActive)
                            end
                            task.wait(0.5)
                            return
                        end
                    end

                    -- Search for next unfinished generator (safe from killer)
                    local targetPoint, dist = findNextUnfinishedGenerator(killer)
                    if not targetPoint or not checkRepairActive() then
                        task.wait(1.5)
                        return
                    end

                    -- Travel if not yet in repair range
                    local curDist = (myHrp.Position - targetPoint.Position).Magnitude
                    if curDist > 4.5 then
                        local arrived = travelToPoint(targetPoint, nil, checkRepairActive)
                        if not checkRepairActive() then return end
                        if not arrived or (myHrp.Position - targetPoint.Position).Magnitude > 4.5 then
                            task.wait(0.15)
                            if not checkRepairActive() then return end
                            travelToPoint(targetPoint, nil, checkRepairActive)
                        end
                    end

                    if not checkRepairActive() then return end

                    -- Verify we actually reached the generator (within 5.2 studs) before initiating repair
                    if (myHrp.Position - targetPoint.Position).Magnitude > 5.2 then
                        task.wait(0.3)
                        return
                    end

                    -- Verify generator is still unfinished upon arrival
                    local isDone, _ = isGeneratorCompleted(targetPoint)
                    if isDone then
                        completedGenerators[targetPoint] = true
                        local gm = getGeneratorModel(targetPoint)
                        if gm then completedGenerators[gm] = true end
                        task.wait(0.3)
                        return
                    end

                    -- In range: initiate active repair & monitor until finished or interrupted
                    if targetPoint and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") and checkRepairActive() then
                        -- v1.50: only ONE repair feature may drive the character at a time.
                        if not claimRepairOwner("PLAIN", 2.5) then
                            task.wait(0.4)
                            return
                        end
                        currentRepairPoint = targetPoint
                        local guid = HttpService:GenerateGUID(false)
                        local actualGenModel = resolveGeneratorInstance(targetPoint, getGeneratorModel(targetPoint))
                        lastCapturedGenModel = actualGenModel
                        lastCapturedGenPoint = targetPoint
                        lastCapturedRepairRequestId = guid
                        remotes.Generator.RepairEvent:FireServer(targetPoint, true, nil, guid, myChar)
                        -- Mirror the game's own repair state protocol (game dump v2.lua:
                        -- 73094 / 73129): the character-local "CheckInterractable" script
                        -- carries "isRepairing" + "RepairRequestId". The game only plays the
                        -- repair animation when the requestId echoed by the server matches
                        -- the stored one (dump 75274-75276) - and that animation is the ONLY
                        -- progress signal (`RepairVFX:FireServer()` on its "spark" marker,
                        -- dump 76336-76339). Without it the session is accepted but the
                        -- generator never moves.
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, guid, true)
                        else
                            pcall(function() myChar:SetAttribute("isRepairing", true) end)
                        end
                        if vdESPState.startVDRepairAnimation then
                            pcall(function() vdESPState.startVDRepairAnimation(targetPoint, "PLAIN") end)
                        end
                        if vdESPState.setVDDoingActionTag then
                            pcall(function() vdESPState.setVDDoingActionTag(true) end)
                        end
                        -- Stand exactly ON the repair point (the game's own repair position,
                        -- game dump v2.lua:73120) - the server only accepts a repair while
                        -- the character is within GENERATOR_DETECTION_RADIUS (4 studs).
                        pcall(function()
                            if (myHrp.Position - targetPoint.Position).Magnitude > 1.0 then
                                myHrp.CFrame = CFrame.new(targetPoint.Position)
                            end
                            myHrp.AssemblyLinearVelocity = Vector3.zero
                            myHrp.AssemblyAngularVelocity = Vector3.zero
                        end)

                        local repairTimeout = tick() + 60
                        while checkRepairActive() and currentRepairPoint == targetPoint and tick() < repairTimeout do
                            -- Priority Interrupt: Teammate was hooked, immediately drop repair to rescue!
                            if autoSaveEnabled and hasHookedTeammates() then
                                remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, guid, myChar)
                                currentRepairPoint = nil
                                task.wait(0.2)
                                break
                            end
                            -- Real-time killer check: break and flee to far generator if killer approaches
                            local k = getKiller()
                            if k and k:FindFirstChild("HumanoidRootPart") then
                                local kDist = (myHrp.Position - k.HumanoidRootPart.Position).Magnitude
                                if kDist < repairSafeDistance then
                                    remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, guid, myChar)
                                    currentRepairPoint = nil
                                    -- Immediately flee to a safe far generator
                                    local fleeTarget = findNextUnfinishedGenerator(k)
                                    if fleeTarget and checkRepairActive() then
                                        travelToPoint(fleeTarget, nil, checkRepairActive)
                                    end
                                    task.wait(0.5)
                                    break
                                end
                            end

                            -- Real-time completion check
                            local doneNow, _ = isGeneratorCompleted(targetPoint)
                            if doneNow then
                                completedGenerators[targetPoint] = true
                                local gm = getGeneratorModel(targetPoint)
                                if gm then completedGenerators[gm] = true end
                                remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, guid, myChar)
                                currentRepairPoint = nil
                                task.wait(0.4)
                                break
                            end

                            -- Keep repair pulse active + emit the game's progress signals.
                            claimRepairOwner("PLAIN", 2.5)
                            remotes.Generator.RepairEvent:FireServer(targetPoint, true, nil, guid, myChar)
                            if vdESPState.applyGameRepairAttributes then
                                vdESPState.applyGameRepairAttributes(myChar, guid, true)
                            end
                            if vdESPState.startVDRepairAnimation then
                                pcall(function() vdESPState.startVDRepairAnimation(targetPoint, "PLAIN") end)
                            end
                            -- Progress heartbeat: the repair animation's "spark" marker fires
                            -- `RepairVFX:FireServer()` (dump 76336-76339) - that fire is what
                            -- the server converts into generator progress.
                            if remotes.Generator:FindFirstChild("RepairVFX") then
                                pcall(function() remotes.Generator.RepairVFX:FireServer() end)
                            end
                            -- Great skillcheck bonus (+1% progression) - the same payload the
                            -- game sends when a skillcheck is passed with a Great result.
                            if remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
                                local sendGenModel = resolveGeneratorInstance(targetPoint, actualGenModel)
                                pcall(function()
                                    remotes.Generator.SkillCheckResultEvent:FireServer(
                                        "success",
                                        1,
                                        sendGenModel,
                                        targetPoint,
                                        guid,
                                        { myChar.Name }
                                    )
                                end)
                            end
                            task.wait(0.8)
                        end

                        -- Always release the repair state (every exit path ends here).
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, nil, false)
                        else
                            pcall(function() myChar:SetAttribute("isRepairing", false) end)
                        end
                        if vdESPState.stopVDRepairAnimation then
                            pcall(function() vdESPState.stopVDRepairAnimation("PLAIN") end)
                        end
                        if vdESPState.setVDDoingActionTag then
                            pcall(function() vdESPState.setVDDoingActionTag(false) end)
                        end

                        if not checkRepairActive() and currentRepairPoint == targetPoint then
                            remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, guid, myChar)
                            currentRepairPoint = nil
                        end
                    end
                end)
                task.wait(0.15)
            end
        end)
    end
})

-- ============================================================
-- 4.1 UNDERGROUND GHOST REPAIR (SUBTERRANEAN PROXIMITY AUTO REPAIR)
-- ============================================================
local ghostRepairEnabled = false
local ghostDepthOffset = 3.2
local ghostRepairPulseInterval = 0.8
ghostAutoReturn = true
local ghostRepairSession = 0
local currentGhostGenPoint = nil
local currentGhostGenModel = nil
local ghostOriginalCFrame = nil

local function stopGhostRepair()
    pcall(function()
        local remotes = getVDRemotes()
        if currentGhostGenPoint and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
            remotes.Generator.RepairEvent:FireServer(currentGhostGenPoint, false, nil, HttpService:GenerateGUID(false), player.Character)
        end
    end)
    -- Release the self-driven repair animation + the "doing action" marker.
    if vdESPState.stopVDRepairAnimation then
        pcall(function() vdESPState.stopVDRepairAnimation("GHOST") end)
    end
    if vdESPState.setVDDoingActionTag then
        pcall(function() vdESPState.setVDDoingActionTag(false) end)
    end
    pcall(function()
        if ghostAutoReturn and ghostOriginalCFrame then
            local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            if myHrp then
                myHrp.CFrame = ghostOriginalCFrame
                myHrp.AssemblyLinearVelocity = Vector3.new(0, 0, 0)
                myHrp.AssemblyAngularVelocity = Vector3.new(0, 0, 0)
            end
        end
    end)
    ghostOriginalCFrame = nil
    currentGhostGenPoint = nil
    currentGhostGenModel = nil
    pcall(function()
        if player.Character then
            player.Character:SetAttribute("isRepairing", false)
            for _, part in ipairs(player.Character:GetDescendants()) do
                if part:IsA("BasePart") and (part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" or part.Name == "Head") then
                    part.CanCollide = true
                end
            end
        end
    end)
    unlockCameraAndMovement()
end
vdESPState.stopGhostRepair = stopGhostRepair

local function findNextUnfinishedGeneratorGhost()
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    local myPos = myHrp and myHrp.Position or Vector3.new(0, 0, 0)
    local candidatePoints = {}
    local processedGenerators = {}

    local function addPoint(pt)
        if pt and pt:IsA("BasePart") and not (myChar and pt:IsDescendantOf(myChar)) then
            local genModel = getGeneratorModel(pt) or pt.Parent
            if genModel and not processedGenerators[genModel] then
                local isCompleted, prog = isGeneratorCompleted(pt)
                if not isCompleted and prog < 99.5 then
                    table.insert(candidatePoints, { point = pt, model = genModel, progress = prog })
                    processedGenerators[genModel] = true
                end
            end
        end
    end

    pcall(function()
        local CollectionService = game:GetService("CollectionService")
        for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
            addPoint(pt)
        end
    end)

    pcall(function()
        local map = workspace:FindFirstChild("Map")
        local mapGens = map and (map:FindFirstChild("Generators") or map:FindFirstChild("new Generators"))
        if mapGens then
            for _, gen in ipairs(mapGens:GetChildren()) do
                for _, desc in ipairs(gen:GetDescendants()) do
                    if desc:IsA("BasePart") and (desc.Name:find("GeneratorPoint") or desc.Name == "RepairPoint") then
                        addPoint(desc)
                    end
                end
            end
        end
    end)

    if #candidatePoints == 0 then
        for _, obj in ipairs(workspace:GetDescendants()) do
            if obj:IsA("BasePart") and (obj.Name == "RepairPoint" or obj.Name == "GeneratorPoint") then
                addPoint(obj)
            end
        end
    end

    if #candidatePoints == 0 then return nil, nil end

    table.sort(candidatePoints, function(a, b)
        if math.abs(a.progress - b.progress) > 1 then
            return a.progress > b.progress
        end
        local distA = (myPos - a.point.Position).Magnitude
        local distB = (myPos - b.point.Position).Magnitude
        return distA < distB
    end)

    return candidatePoints[1].point, candidatePoints[1].model
end

local function startGhostRepairThread()
    ghostRepairSession = ghostRepairSession + 1
    local thisSession = ghostRepairSession

    -- Position the character relative to the tagged repair point.
    -- Rung 1 keeps the configured underground depth (hidden from the Killer, but still INSIDE
    -- the radius the server accepts), every following rung climbs towards the repair point
    -- because the server validates the repair against the REAL character position
    -- (game dump v2.lua:70752, 72904, 73120).
    local function ghostDesiredPos(pt, model)
        if not pt then return nil end
        local depth = vdESPState.repairDepth and vdESPState.repairDepth() or ghostDepthOffset
        if depth <= 0 then
            -- Final rung: exactly on the repair point (the position the game itself repairs from)
            return Vector3.new(pt.Position.X, pt.Position.Y, pt.Position.Z)
        end
        -- BUG-2 (fix): never sink deeper than the server's acceptance radius
        -- (GENERATOR_DETECTION_RADIUS = 4 studs, 3D - dump 70752).
        local maxDepth = vdESPState.maxRepairDepth or 3.2
        local below = math.clamp(math.min(depth, ghostDepthOffset), 0, maxDepth)
        if vdESPState.computeGenUndergroundPoint then
            local pos = vdESPState.computeGenUndergroundPoint(pt, model, below, nil, maxDepth)
            if pos then return pos end
        end
        return pt.Position - Vector3.new(0, below, 0)
    end

    -- Capture surface original CFrame immediately before going underground
    local initialChar = player.Character
    local initialHrp = initialChar and initialChar:FindFirstChild("HumanoidRootPart")
    if not ghostOriginalCFrame and initialHrp then
        ghostOriginalCFrame = initialHrp.CFrame
    end

    -- 1. High-frequency dedicated subterranean position lock thread:
    -- Constantly spam-enforces the teleport to designated target underground every 0.1s
    task.spawn(function()
        while ghostRepairEnabled and (ghostRepairSession == thisSession) and scriptRunning do
            pcall(function()
                local c = player.Character
                local hrp = c and c:FindFirstChild("HumanoidRootPart")
                local hum = c and c:FindFirstChildOfClass("Humanoid")
                if hrp and hum and hum.Health > 0 and not isCharacterHooked(c) and not isCharacterKnocked(c) then
                    local pt = currentGhostGenPoint
                    if pt and pt.Parent and pt:IsA("BasePart") then
                        local desiredPos = ghostDesiredPos(pt, currentGhostGenModel) or (pt.Position - Vector3.new(0, ghostDepthOffset, 0))
                        hrp.CFrame = CFrame.new(desiredPos)
                        hrp.AssemblyLinearVelocity = Vector3.zero
                        hrp.AssemblyAngularVelocity = Vector3.zero

                        -- Disable collisions on character parts so terrain/floor geometry cannot pop body above ground
                        for _, part in ipairs(c:GetDescendants()) do
                            if part:IsA("BasePart") and part.CanCollide then
                                part.CanCollide = false
                            end
                        end
                    end
                end
            end)
            task.wait(0.1)
        end
    end)

    -- 2. Main Ghost Repair orchestration thread
    task.spawn(function()
        while ghostRepairEnabled and (ghostRepairSession == thisSession) and scriptRunning do
            local iterSuccess, iterErr = pcall(function()
                local myChar = player.Character
                if not myChar or not myChar:IsDescendantOf(workspace) then
                    task.wait(0.5)
                    return
                end
                local hum = myChar:FindFirstChildOfClass("Humanoid")
                local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                if not myHrp or not hum or hum.Health <= 0 then
                    task.wait(0.5)
                    return
                end
                if isCharacterHooked(myChar) or isCharacterKnocked(myChar) then
                    task.wait(0.5)
                    return
                end

                local targetPoint, genModel = findNextUnfinishedGeneratorGhost()
                if not targetPoint or not genModel then
                    WindUI:Notify({ Title = "Ghost Gen", Content = "All generators 100% completed!", Duration = 3 })
                    if ghostAutoReturn and ghostOriginalCFrame and myHrp then
                        myHrp.CFrame = ghostOriginalCFrame
                        myHrp.AssemblyLinearVelocity = Vector3.zero
                        ghostOriginalCFrame = nil
                    end
                    task.wait(2.5)
                    return
                end

                currentGhostGenPoint = targetPoint
                currentGhostGenModel = genModel
                if vdESPState.repairDepthReset then vdESPState.repairDepthReset() end

                local remotes = getVDRemotes()
                if not remotes.Generator or not remotes.Generator:FindFirstChild("RepairEvent") then
                    task.wait(1)
                    return
                end

                local genName = genModel.Name or "Generator"
                local isDone, currentProg = isGeneratorCompleted(targetPoint)
                WindUI:Notify({
                    Title = "👻 Ghost Repair",
                    Content = string.format("Subterranean fixing %s [%.0f%%]", genName, currentProg or 0),
                    Duration = 2
                })

                -- Save surface CFrame if not already captured
                if not ghostOriginalCFrame and myHrp then
                    ghostOriginalCFrame = myHrp.CFrame
                end

                -- v1.50: only ONE repair feature may drive the character at a time.
                if not claimRepairOwner("GHOST", 2.5) then
                    task.wait(0.5)
                    return
                end

                -- Position character under the repair point (bypasses the server's X/Z distance check invisibly)
                local initDesiredPos = ghostDesiredPos(targetPoint, genModel) or (targetPoint.Position - Vector3.new(0, ghostDepthOffset, 0))
                local safeUndergroundCFrame = CFrame.new(initDesiredPos)
                if myHrp then
                    myHrp.CFrame = safeUndergroundCFrame
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                end

                local requestId = HttpService:GenerateGUID(false)
                local actualGenModel = resolveGeneratorInstance(targetPoint, genModel)
                lastCapturedGenModel = actualGenModel
                lastCapturedGenPoint = targetPoint
                lastCapturedRepairRequestId = requestId

                -- Begin Repair on server (mirrors the game's own repair protocol, dump 73130)
                pcall(function()
                    remotes.Generator.RepairEvent:FireServer(targetPoint, true, nil, requestId, myChar)
                end)
                if vdESPState.applyGameRepairAttributes then
                    vdESPState.applyGameRepairAttributes(myChar, requestId, true)
                else
                    myChar:SetAttribute("isRepairing", true)
                end
                -- Play the repair animation ourselves + mark the "doing action" state, so the
                -- server receives the same progress signal the game sends (RepairVFX).
                if vdESPState.startVDRepairAnimation then
                    pcall(function() vdESPState.startVDRepairAnimation(targetPoint, "GHOST") end)
                end
                if vdESPState.setVDDoingActionTag then
                    pcall(function() vdESPState.setVDDoingActionTag(true) end)
                end
                local lastObservedProg = currentProg or 0
                local lastProgressTick = tick()
                local lastVFXHeartbeat = 0

                local genTimeout = tick() + 75
                while ghostRepairEnabled and (ghostRepairSession == thisSession) and scriptRunning and tick() < genTimeout do
                    local doneNow, progNow = isGeneratorCompleted(targetPoint)
                    if doneNow or (progNow and progNow >= 99.5) then
                        completedGenerators[targetPoint] = true
                        completedGenerators[genModel] = true
                        pcall(function()
                            remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                        end)
                        currentGhostGenPoint = nil
                        currentGhostGenModel = nil
                        if vdESPState.stopVDRepairAnimation then
                            pcall(function() vdESPState.stopVDRepairAnimation("GHOST") end)
                        end
                        if vdESPState.setVDDoingActionTag then
                            pcall(function() vdESPState.setVDDoingActionTag(false) end)
                        end
                        WindUI:Notify({ Title = "👻 Ghost Repair", Content = "⚡ " .. genName .. " Fixed 100%! Next...", Duration = 2 })
                        task.wait(0.4)
                        break
                    end

                    -- Keep repair pulse active
                    pcall(function()
                        remotes.Generator.RepairEvent:FireServer(targetPoint, true, nil, requestId, myChar)
                    end)

                    -- PROGRESS HEARTBEAT (game dump v2.lua:76336-76339): the repair animation's
                    -- "spark" marker fires `RepairVFX:FireServer()` and THAT is what the server
                    -- turns into generator progress. Mirror it here as well.
                    if (tick() - (lastVFXHeartbeat or 0)) >= 0.5 then
                        lastVFXHeartbeat = tick()
                        if remotes.Generator:FindFirstChild("RepairVFX") then
                            pcall(function()
                                remotes.Generator.RepairVFX:FireServer()
                            end)
                        end
                    end
                    if vdESPState.startVDRepairAnimation then
                        pcall(function() vdESPState.startVDRepairAnimation(targetPoint, "GHOST") end)
                    end
                    -- v1.50: keep the repair ownership alive for the whole repair.
                    claimRepairOwner("GHOST", 2.5)

                    -- Re-assert the game's repair state protocol: the game's own client clears
                    -- "isRepairing" on the character-local "CheckInterractable" script
                    -- (game dump v2.lua:72298 / 72743) and the repair animation - the only
                    -- progress signal `RepairVFX:FireServer()` (dump 76338) - is only played
                    -- when that attribute is true when the server's RepairAnim arrives
                    -- (dump 75276).
                    if vdESPState.applyGameRepairAttributes then
                        vdESPState.applyGameRepairAttributes(myChar, requestId, true)
                    end

                    -- Send Great Skill Check Progression Boost (+1% per pulse directly with { player.Name })
                    if remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
                        local sendGenModel = resolveGeneratorInstance(targetPoint, actualGenModel or genModel)
                        pcall(function()
                            remotes.Generator.SkillCheckResultEvent:FireServer(
                                "success",
                                1,
                                sendGenModel,
                                targetPoint,
                                requestId,
                                { player.Name }
                            )
                        end)
                    end

                    -- Watchdog: the server validates the repair against our REAL character position.
                    -- When the generator stops progressing, climb one rung towards the repair point
                    -- and restart the repair session with a FRESH requestId.
                    if (progNow or 0) > (lastObservedProg + 0.01) then
                        lastObservedProg = progNow or 0
                        lastProgressTick = tick()
                    elseif (tick() - lastProgressTick) >= 1.2 then
                        lastProgressTick = tick()
                        if vdESPState.repairDepthStepShallower and vdESPState.repairDepthStepShallower() then
                            pcall(function()
                                remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                            end)
                            requestId = HttpService:GenerateGUID(false)
                            lastCapturedRepairRequestId = requestId
                            local shallowerPos = ghostDesiredPos(targetPoint, genModel)
                            if myHrp and shallowerPos then
                                myHrp.CFrame = CFrame.new(shallowerPos)
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                            end
                            pcall(function()
                                remotes.Generator.RepairEvent:FireServer(targetPoint, true, nil, requestId, myChar)
                            end)
                            if vdESPState.applyGameRepairAttributes then
                                vdESPState.applyGameRepairAttributes(myChar, requestId, true)
                            end
                        end
                    end

                    -- Constantly anchor underground and freeze physics to prevent falling into the void
                    if myHrp then
                        local desiredPos = ghostDesiredPos(targetPoint, genModel) or (targetPoint.Position - Vector3.new(0, ghostDepthOffset, 0))
                        myHrp.CFrame = CFrame.new(desiredPos)
                        myHrp.AssemblyLinearVelocity = Vector3.zero
                        myHrp.AssemblyAngularVelocity = Vector3.zero
                    end

                    task.wait(ghostRepairPulseInterval)
                end

                if currentGhostGenPoint == targetPoint then
                    pcall(function()
                        remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                    end)
                    currentGhostGenPoint = nil
                    currentGhostGenModel = nil
                end
            end)

            if not iterSuccess then
                task.wait(0.5)
            end
            task.wait(0.2)
        end

        stopGhostRepair()
    end)
end

V_ObjectiveSection:Toggle({
    Title = "Underground Ghost Repair",
    Description = "Repairs generators 7 studs underground, bypassing server distance checks while 100% safe from killer.",
    Default = false,
    Callback = function(v)
        ghostRepairEnabled = v
        if v then
            if ghostRepairEXEnabled then
                ghostRepairEXEnabled = false
                ghostRepairEXSession = ghostRepairEXSession + 1
                if stopGhostRepairEX then pcall(stopGhostRepairEX) end
            end
            ghostOriginalCFrame = nil
            completedGenerators = {}
            startGhostRepairThread()
        else
            ghostRepairSession = ghostRepairSession + 1
            stopGhostRepair()
        end
    end
})

-- ============================================================
-- 4.2 UNDERGROUND REPAIR GENERATOR EX (0.0001s REAL-POS LOCK & PURPLE TARGET)
-- ============================================================
pcall(function()
local CollectionService = game:GetService("CollectionService")
local RunService = game:GetService("RunService")
local ghostEXOriginalCFrame = nil
local ghostEXSteppedConn = nil
local ghostEXHeartbeatConn = nil
local ghostEXHighlight = nil
local ghostEXHighlightModel = nil
local ghostEXRepairRequestId = nil
local ghostEXActiveDepth = nil
local ghostEXTransiting = false
local ghostEXCurrentFloorY = nil
local ghostEXRetryDepthStep = 0
-- v1.50 (LEAK FIX): the repair animation is now kept in PER-OWNER slots.
-- Before v1.50 all three repair features (plain "Auto Repair Generator",
-- "Underground Ghost Repair" and "Underground Repair Generator EX") shared ONE
-- global track slot. Every switch of repair point STOPPED the previous track but
-- never DESTROYED its Animation - and a Roblox AnimationTrack is only released
-- when its Animation instance is destroyed. The features alternate between
-- different generators roughly once per second, so the Animator accumulated one
-- dead Animation + AnimationTrack per switch: thousands of them over a session,
-- growing with every match until the client froze / crashed.
-- Every owner now owns its slot and a slot is released COMPLETELY
-- (conn disconnected + track stopped + Animation destroyed) before it is reused.
local repairAnimSlots = {}
local ghostEXVFXHeartbeat = 0
local ghostEXLastVFXFire = 0
-- SURFACE REPAIR MODE (v1.49)
-- The generator can only be repaired while the character stands on/next to the repair
-- point - the server validates the repair against the REAL character position and the
-- game's own controller force-stops the repair once the character drifts more than
-- GENERATOR_DETECTION_RADIUS + 1 studs away (game dump v2.lua:70752, 72904).
-- The EX used to BURY the character under the generator FIRST and only then try to
-- repair, so the session was rejected every time and the character stayed under the
-- floor while the generator never moved ("it only goes underground and never fixes").
-- v1.49 therefore repairs from the SURFACE whenever the Killer is far away and only
-- dives underground when the Killer actually approaches.
local ghostEXSurfaceMode = false
local ghostEXSurfacePos = nil
-- Mirror of the flag above for the shared helper blocks (the movement bypass must be
-- switched OFF while the character repairs in the open, otherwise the server would not
-- track the character at the repair point and the repair would be rejected).
vdESPState.ghostEXSurfaceMode = false

-- THE GAME'S OWN REPAIR ANIMATIONS (game dump v2.lua:73729-73734)
-- The server broadcasts "RepairAnim" with the animation NAME ("GeneratorPointN") and the
-- animation ID; the client plays it and the "spark" marker of that animation fires
-- `RepairVFX:FireServer()` (dump 76336-76339). That fire is the ONLY thing that reports
-- the repair work to the server - the server turns it into generator progress.
-- BUG-3 (v1.48): while the character was buried underground the server never delivered a
-- usable RepairAnim to us, so the animation never played, the "spark" marker never fired,
-- no RepairVFX was sent and the generator stayed at 0% - the character just sat under the
-- floor doing nothing. The EX now plays the repair animation ITSELF (same animation id the
-- game uses) and fires the very same RepairVFX heartbeat, so the progress signal reaches
-- the server no matter where the character is standing.
local EX_REPAIR_ANIM_IDS = {
    ["GeneratorPoint1"] = "rbxassetid://83160743983246",
    ["GeneratorPoint2"] = "rbxassetid://92960319113695",
    ["GeneratorPoint3"] = "rbxassetid://136553272065734",
    ["GeneratorPoint4"] = "rbxassetid://101968088258360"
}

-- Resolves the repair animation id of a repair point ("GeneratorPointN").
local function exRepairAnimIdFor(pt)
    if not pt then return nil end
    local name = pt.Name or ""
    if EX_REPAIR_ANIM_IDS[name] then
        return EX_REPAIR_ANIM_IDS[name], name
    end
    -- Fallback: match by the trailing index (the slots are named GeneratorPoint1..4).
    local idx = tonumber(string.match(name, "(%d+)$"))
    if idx then
        local key = "GeneratorPoint" .. tostring(idx)
        if EX_REPAIR_ANIM_IDS[key] then
            return EX_REPAIR_ANIM_IDS[key], key
        end
    end
    return nil, name
end

-- TRUE while OUR OWN looping repair track for the given animation id is running.
--
-- BUG (v1.49): this used to also match the GAME's own track for the same animation id.
-- The game's repair animations are loaded WITHOUT `Looped = true` (game dump v2.lua:
-- 74126-74135), so the game's track produces exactly ONE "spark" marker -> ONE
-- `RepairVFX:FireServer()` (dump 76336-76339) and then stops. Because the game's
-- non-looped track matched, our LOOPING track was never created - the progress signal
-- died after the first spark and the generator stayed at 0% while the character sat
-- under the floor ("stays underground, generator never repaired").
-- Only OUR OWN track counts now: it is the one that keeps producing sparks.
local function exRepairAnimAlreadyPlaying(animId, owner)
    if not animId then return false end
    local slot = repairAnimSlots[owner or "shared"]
    if slot and slot.track and slot.track.IsPlaying then
        local ownAnim = slot.track.Animation
        if ownAnim and ownAnim.AnimationId == animId then
            return true
        end
    end
    return false
end

-- Returns (and lazily creates) the animation slot of an owner.
local function exRepairAnimSlot(owner)
    owner = owner or "shared"
    local slot = repairAnimSlots[owner]
    if not slot then
        slot = { track = nil, conn = nil, anim = nil, animId = nil }
        repairAnimSlots[owner] = slot
    end
    return slot
end

-- Releases a slot COMPLETELY. Destroying the Animation is what actually frees the
-- AnimationTrack inside the Animator - stopping the track alone leaves it behind.
local function exReleaseRepairAnimSlot(slot)
    if not slot then return end
    pcall(function()
        if slot.conn then slot.conn:Disconnect() end
    end)
    slot.conn = nil
    pcall(function()
        if slot.track then slot.track:Stop() end
    end)
    slot.track = nil
    pcall(function()
        if slot.anim then slot.anim:Destroy() end
    end)
    slot.anim = nil
    slot.animId = nil
end

-- Plays the repair animation ourselves and mirrors the game's "spark" -> RepairVFX chain.
local function exStartRepairAnimation(pt, force, owner)
    owner = owner or "shared"
    local animId = exRepairAnimIdFor(pt)
    if not animId then return false end
    -- Our own looping track is already running for this repair point -> KEEP it. The track
    -- must never be restarted, otherwise the "spark" marker (which fires at a fixed moment
    -- inside the animation) would never be reached and the progress signal would die.
    if not force and exRepairAnimAlreadyPlaying(animId, owner) then return true end
    local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
    if not hum then return false end
    local animator = hum:FindFirstChildOfClass("Animator")
    if not animator then
        pcall(function()
            animator = Instance.new("Animator")
            animator.Parent = hum
        end)
    end
    if not animator then return false end
    pcall(function()
        local slot = exRepairAnimSlot(owner)
        -- Release the previous track COMPLETELY (Animation included) so the Animator
        -- never keeps a dead AnimationTrack alive.
        exReleaseRepairAnimSlot(slot)
        -- The Animation object must stay alive for the lifetime of the track, otherwise
        -- `track.Animation` becomes nil and the "already playing" check breaks.
        local anim = Instance.new("Animation")
        anim.AnimationId = animId
        local track = animator:LoadAnimation(anim)
        track.Looped = true
        track.Priority = Enum.AnimationPriority.Action2
        track:Play(0.2)
        slot.track = track
        slot.anim = anim
        slot.animId = animId
        -- The game's own spark marker (dump 76336-76339): the server turns this fire into
        -- generator progress. Roblox raises an error for a missing marker, so it is guarded.
        pcall(function()
            slot.conn = track:GetMarkerReachedSignal("spark"):Connect(function()
                local remotes = getVDRemotes()
                if remotes.Generator and remotes.Generator:FindFirstChild("RepairVFX") then
                    pcall(function() remotes.Generator.RepairVFX:FireServer() end)
                end
            end)
        end)
    end)
    return true
end

local function exStopRepairAnimation(owner)
    exReleaseRepairAnimSlot(repairAnimSlots[owner or "shared"])
end

-- Releases EVERY repair animation slot (used on shutdown / match reset).
local function exStopAllRepairAnimations()
    for _, slot in pairs(repairAnimSlots) do
        exReleaseRepairAnimSlot(slot)
    end
    repairAnimSlots = {}
end

-- The "doing action" tag is what the game puts on the HumanoidRootPart while a survivor
-- repairs (reference: "doing action" - added while repairing/healing/skillcheck fail).
-- The EX used to REMOVE it right before firing the RepairEvent, so the server never saw
-- the "I am repairing" marker.
local function exSetDoingActionTag(active)
    pcall(function()
        local myChar = player.Character
        if not myChar then return end
        local myHrp = myChar:FindFirstChild("HumanoidRootPart")
        if not CollectionService then return end
        if active then
            if myHrp then pcall(function() CollectionService:AddTag(myHrp, "doing action") end) end
        else
            if myHrp then pcall(function() CollectionService:RemoveTag(myHrp, "doing action") end) end
        end
    end)
end

-- Shared with the non-EX "Underground Ghost Repair" so both repair paths emit the very
-- same progress signal the game emits (repair animation + "spark" -> RepairVFX).
vdESPState.startVDRepairAnimation = function(pt, owner) return exStartRepairAnimation(pt, false, owner) end
vdESPState.stopVDRepairAnimation = function(owner) exStopRepairAnimation(owner) end
vdESPState.stopAllRepairAnimations = function() exStopAllRepairAnimations() end
vdESPState.setVDDoingActionTag = function(active) exSetDoingActionTag(active) end

-- ADAPTIVE REPAIR DEPTH LADDER (studs BELOW the tagged "GeneratorPoint")
-- The server validates the repair against the REAL character position. The game itself only
-- accepts a repair while the character is within GENERATOR_DETECTION_RADIUS (4 studs, 3D) of
-- the repair point and force-stops it beyond 5 studs (game dump v2.lua:70752, 70855, 72904).
-- BUG-2 (fix): the ladder used to start at 7.0 studs - OUTSIDE that radius - so the first
-- RepairEvent of every generator was rejected and the character idled under the floor for ~19s
-- ("stays underground, generator never repaired"). The ladder now starts INSIDE the radius
-- (3.2 studs below the repair point) and climbs towards the exact repair point (0.0, the
-- position the game's own startRepair uses - game dump v2.lua:73120) only if needed.
local EX_DEPTH_LADDER = { 3.2, 2.8, 2.4, 2.0, 1.6, 1.2, 0.8, 0.4, 0.0 }
local exDepthIdx = 1

-- Thin wrappers over the shared ladder (vdESPState.repairDepth*) so the "Underground Ghost
-- Repair" and the "Underground Repair Generator EX" stay in sync with each other.
local function exCurrentDepth()
    if vdESPState.repairDepth then return vdESPState.repairDepth() end
    return EX_DEPTH_LADDER[math.clamp(exDepthIdx, 1, #EX_DEPTH_LADDER)] or 0.0
end

-- Steps one rung SHALLOWER (closer to the repair point). Returns false when exhausted.
local function exStepShallower()
    if vdESPState.repairDepthStepShallower then
        return vdESPState.repairDepthStepShallower()
    end
    if exDepthIdx < #EX_DEPTH_LADDER then
        exDepthIdx = exDepthIdx + 1
        return true
    end
    return false
end

local function exResetDepth()
    if vdESPState.repairDepthReset then
        vdESPState.repairDepthReset()
    end
    exDepthIdx = 1
end

local function exDepthExhausted()
    if vdESPState.repairDepthExhausted then return vdESPState.repairDepthExhausted() end
    return exDepthIdx >= #EX_DEPTH_LADDER
end

-- Distance between the Killer and a world position (math.huge when no Killer is alive).
-- Used by the surface repair to decide when it is safe to repair in the open.
local function exKillerDistanceTo(worldPos)
    if not worldPos then return math.huge end
    local killer = getKiller and getKiller()
    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
    if not kHrp then return math.huge end
    return (kHrp.Position - worldPos).Magnitude
end

-- The world position the EX has to stand on to repair a generator (game dump v2.lua:73120
-- tweens the HumanoidRootPart exactly ONTO the repair point).
local function exSurfaceRepairPos(pt)
    if not pt then return nil end
    return Vector3.new(pt.Position.X, pt.Position.Y, pt.Position.Z)
end

local function clearGhostEXGenMarker()
    if ghostEXHighlight then
        pcall(function() ghostEXHighlight:Destroy() end)
        ghostEXHighlight = nil
    end
    if ghostEXHighlightModel and ghostEXHighlightModel.Parent then
        local oldHl = ghostEXHighlightModel:FindFirstChild("GhostEXGenHighlight")
        if oldHl then pcall(function() oldHl:Destroy() end) end
    end
    ghostEXHighlightModel = nil
end

local function setGhostEXGenMarker(genModel, targetPoint)
    local adorneeObj = (genModel and genModel.Parent) and genModel or targetPoint
    if not adorneeObj or not adorneeObj.Parent then
        clearGhostEXGenMarker()
        return
    end
    local existingGenHl = adorneeObj:FindFirstChild("GenESPHighlight")
    if existingGenHl and existingGenHl:IsA("Highlight") then
        existingGenHl.FillColor = Color3.fromRGB(170, 0, 255)
        existingGenHl.OutlineColor = Color3.fromRGB(235, 150, 255)
    end
    if ghostEXHighlight and ghostEXHighlight.Parent and ghostEXHighlightModel == adorneeObj then
        ghostEXHighlight.FillColor = Color3.fromRGB(170, 0, 255)
        ghostEXHighlight.OutlineColor = Color3.fromRGB(235, 150, 255)
        return
    end
    clearGhostEXGenMarker()
    pcall(function()
        local hl = Instance.new("Highlight")
        hl.Name = "GhostEXGenHighlight"
        hl.FillColor = Color3.fromRGB(170, 0, 255)
        hl.OutlineColor = Color3.fromRGB(235, 150, 255)
        hl.FillTransparency = 0.25
        hl.OutlineTransparency = 0.0
        hl.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
        hl.Adornee = adorneeObj
        hl.Parent = adorneeObj
        ghostEXHighlight = hl
        ghostEXHighlightModel = adorneeObj
    end)
end

local function unlockGhostEXMotion(char, hrp, clearAttributes, restoreCollision)
    if hrp and hrp.Anchored then
        pcall(function() hrp.Anchored = false end)
    end
    if char then
        if clearAttributes then
            pcall(function()
                if char:GetAttribute("Immobile") == true then char:SetAttribute("Immobile", false) end
                if char:GetAttribute("AC_ServerAnchor") ~= nil then char:SetAttribute("AC_ServerAnchor", nil) end
                if char:GetAttribute("Rooted") == true then char:SetAttribute("Rooted", false) end
            end)
        end
        for _, part in ipairs(char:GetDescendants()) do
            if part:IsA("BasePart") then
                if restoreCollision then
                    if part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" then
                        part.CanCollide = true
                    end
                elseif part.CanCollide then
                    part.CanCollide = false
                end
            end
        end
    end
end


local function isGenSlotBusy(pt, myChar)
    if not pt or not pt.Parent then return true end
    if CollectionService and (CollectionService:HasTag(pt, "Occupied") or CollectionService:HasTag(pt, "Blocked")) then
        return true
    end
    if pt:GetAttribute("Occupied") == true or pt:GetAttribute("InUse") == true then
        return true
    end
    local slotPrompt = pt:FindFirstChildOfClass("ProximityPrompt")
    if slotPrompt and not slotPrompt.Enabled then
        return true
    end
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and plr.Character ~= myChar then
            local oHrp = plr.Character:FindFirstChild("HumanoidRootPart")
            if oHrp then
                local dist = (oHrp.Position - pt.Position).Magnitude
                if (dist <= 6.8 and plr.Character:GetAttribute("isRepairing") == true) or dist <= 3.8 then
                    return true
                end
            end
        end
    end
    return false
end

local function findNearestGeneratorSlotsEX(excludeModel)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    local myPos = myHrp and myHrp.Position or Vector3.new(0, 0, 0)
    local killer = getKiller and getKiller()
    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
    local kPos = kHrp and kHrp.Position or nil
    local genBuckets = {}
    local seenPoints = {}

    local function addPoint(pt)
        if pt and pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not (myChar and pt:IsDescendantOf(myChar)) then
            if pt:FindFirstAncestor("Lobby") or seenPoints[pt] then return end
            seenPoints[pt] = true
            local genModel = getGeneratorModel(pt) or pt.Parent
            if genModel and genModel:IsDescendantOf(workspace) then
                local isCompleted, prog = isGeneratorCompleted(pt)
                if not isCompleted and (prog or 0) < 99.5 then
                    local bucket = genBuckets[genModel]
                    local myD = (myPos - pt.Position).Magnitude
                    local kD = kPos and (kPos - pt.Position).Magnitude or math.huge
                    if not bucket then
                        bucket = {
                            model = genModel,
                            progress = prog or 0,
                            dist = myD,
                            killerDist = kD,
                            points = {}
                        }
                        genBuckets[genModel] = bucket
                    else
                        if myD < bucket.dist then
                            bucket.dist = myD
                        end
                        if kD < bucket.killerDist then
                            bucket.killerDist = kD
                        end
                    end
                    table.insert(bucket.points, pt)
                end
            end
        end
    end

    pcall(function()
        for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
            addPoint(pt)
        end
    end)

    pcall(function()
        local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        local mapGens = map and (map:FindFirstChild("Generators") or map:FindFirstChild("new Generators") or map:FindFirstChild("generators"))
        if mapGens then
            for _, gen in ipairs(mapGens:GetChildren()) do
                for _, desc in ipairs(gen:GetDescendants()) do
                    if desc:IsA("BasePart") and (desc.Name:find("GeneratorPoint") or desc.Name == "RepairPoint") then
                        addPoint(desc)
                    end
                end
            end
        end
    end)

    if not next(genBuckets) and (tick() - (vdESPState.lastGenFallbackScanTick or 0)) >= 4.0 then
        vdESPState.lastGenFallbackScanTick = tick()
        for _, obj in ipairs(workspace:GetDescendants()) do
            if obj:IsA("BasePart") and (obj.Name == "RepairPoint" or obj.Name == "GeneratorPoint") then
                addPoint(obj)
            end
        end
    end

    local candidates = {}
    for _, bucket in pairs(genBuckets) do
        -- Prefer unoccupied slots first within this generator
        table.sort(bucket.points, function(a, b)
            local busyA = isGenSlotBusy(a, myChar) and 1 or 0
            local busyB = isGenSlotBusy(b, myChar) and 1 or 0
            if busyA ~= busyB then
                return busyA < busyB
            end
            if kPos then
                return (kPos - a.Position).Magnitude > (kPos - b.Position).Magnitude
            end
            return (myPos - a.Position).Magnitude < (myPos - b.Position).Magnitude
        end)
        table.insert(candidates, bucket)
    end

    if #candidates == 0 then return nil, nil, nil end

    if excludeModel and #candidates > 1 then
        local filtered = {}
        for _, c in ipairs(candidates) do
            if c.model ~= excludeModel then
                table.insert(filtered, c)
            end
        end
        if #filtered > 0 then
            candidates = filtered
        end
    end

    if kPos then
        -- Always choose generator furthest away from Killer (break very close ties by higher progress / closer distance)
        table.sort(candidates, function(a, b)
            if math.abs(a.killerDist - b.killerDist) > 10 then
                return a.killerDist > b.killerDist
            end
            if math.abs(a.progress - b.progress) > 2 then
                return a.progress > b.progress
            end
            return a.dist < b.dist
        end)
    else
        table.sort(candidates, function(a, b)
            return a.dist < b.dist
        end)
    end
    return candidates[1].points[1], candidates[1].model, candidates[1].points, false
end

stopGhostRepairEX = function()
    vdESPState.ghostEXPaused = false
    ghostEXTransiting = false
    -- Leave the surface repair mode (v1.49) - otherwise the position lock would keep
    -- holding the character on the repair point after the EX was stopped.
    ghostEXSurfaceMode = false
    ghostEXSurfacePos = nil
    vdESPState.ghostEXSurfaceMode = false
    if ghostEXSteppedConn then
        pcall(function() ghostEXSteppedConn:Disconnect() end)
        ghostEXSteppedConn = nil
    end
    if ghostEXHeartbeatConn then
        pcall(function() ghostEXHeartbeatConn:Disconnect() end)
        ghostEXHeartbeatConn = nil
    end
    pcall(function()
        local remotes = getVDRemotes()
        if currentGhostEXPoint and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
            local reqId = ghostEXRepairRequestId or HttpService:GenerateGUID(false)
            remotes.Generator.RepairEvent:FireServer(currentGhostEXPoint, false, nil, reqId, player.Character)
        end
    end)
    clearGhostEXGenMarker()
    -- Stop the self-driven repair animation and clear the "doing action" marker again.
    pcall(function() exStopRepairAnimation("EX") end)
    pcall(function() exSetDoingActionTag(false) end)
    pcall(function()
        local myChar = player.Character
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        local isKillerNow = (vdESPState and vdESPState.isActualKiller and vdESPState.isActualKiller()) or autoCatchEnabled or autoCatchEXEnabled
        local inLobbyOrLoading = vdESPState and ((vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()))
        if not isKillerNow and not inLobbyOrLoading and ghostAutoReturn and ghostEXOriginalCFrame and myHrp then
            if vdESPState.microTransitTo then
                vdESPState.microTransitTo(myChar, myHrp, ghostEXOriginalCFrame.Position, nil, false)
            end
            myHrp.Anchored = false
            myHrp.CFrame = ghostEXOriginalCFrame
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
        end
    end)
    ghostEXOriginalCFrame = nil
    ghostEXRepairRequestId = nil
    ghostEXHoldPos = nil
    ghostEXActiveDepth = nil
    ghostEXCurrentFloorY = nil
    ghostEXRetryDepthStep = 0
    currentGhostEXPoint = nil
    currentGhostEXModel = nil
    pcall(function()
        if player.Character then
            player.Character:SetAttribute("isRepairing", false)
            local hrp = player.Character:FindFirstChild("HumanoidRootPart")
            if hrp and CollectionService then
                pcall(function() CollectionService:RemoveTag(hrp, "doing action") end)
            end
            for _, part in ipairs(player.Character:GetDescendants()) do
                if part:IsA("BasePart") and (part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" or part.Name == "Head") then
                    part.CanCollide = true
                end
            end
            if vdESPState.setMovementBypass then
                vdESPState.setMovementBypass(player.Character, false)
            end
        end
    end)
    unlockCameraAndMovement()
end

local function startGhostRepairEXThread()
    ghostRepairEXSession = ghostRepairEXSession + 1
    local thisSession = ghostRepairEXSession
    vdESPState.ghostEXPaused = false
    ghostEXTransiting = false
    ghostEXRetryDepthStep = 0

    local function checkEXActive()
        if (vdESPState and vdESPState.isActualKiller and vdESPState.isActualKiller()) or autoCatchEnabled or autoCatchEXEnabled then
            return false
        end
        return ghostRepairEXEnabled and (ghostRepairEXSession == thisSession) and scriptRunning
    end

    -- Shared by the surface repair and the underground lock: TRUE when another Survivor
    -- feature (Auto Flee / Rescue EX / Auto Lever EX / Auto Exit EX) currently owns the
    -- character's position - the repair must not fight it.
    local function isYieldingHoldOnly()
        if not vdESPState then return false end
        return (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
            or (vdESPState.autoFleeEnabled and (vdESPState.autoFleeBlocking or vdESPState.autoFleeHoldPos ~= nil))
            or (vdESPState.rescueEXEnabled and (vdESPState.rescueEXWantsPriority or (not vdESPState.rescueEXPaused and vdESPState.rescueEXHoldPos ~= nil)))
            or ((vdESPState.autoLeverEXEnabled or vdESPState.autoExitEXEnabled) and (vdESPState.autoLeverEXWantsPriority or (not vdESPState.autoLeverEXPaused and vdESPState.autoLeverEXHoldPos ~= nil)))
    end

    local function isBlockedByStandaloneAutoFlee(pt, myHrpRef, extraMargin)
        if isYieldingHoldOnly() then return true end
        if not vdESPState then return false end
        if vdESPState.autoFleeEnabled and vdESPState.autoFleePauseUntil and tick() < vdESPState.autoFleePauseUntil then
            return true
        end
        local safeDist = (tonumber(vdESPState.autoFleeDistance) or 100) + (extraMargin or 0)
        local killer = getKiller and getKiller()
        local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
        if kHrp then
            if pt and pt.Parent and (kHrp.Position - pt.Position).Magnitude <= safeDist then
                return true
            end
            if myHrpRef and myHrpRef.Parent and (kHrp.Position - myHrpRef.Position).Magnitude <= (tonumber(vdESPState.autoFleeDistance) or 100) then
                return true
            end
        end
        return false
    end

    -- PROTOCOL-FAITHFUL REPAIR BURST (game dump v2.lua:73091-73131)
    -- The game's own startRepair does exactly this:
    --   script.isRepairing = true / script.RepairRequestId = <GUID>
    --   humanoidRootPart.Anchored = true
    --   HRP tweened onto the repair point (CFrame.lookAt(repairPoint, generatorBody))
    --   RepairEvent:FireServer(repairPoint, true, nil, requestId, character)
    --   -> the server answers with RepairAnim -> the client plays the repair animation
    --      -> the "spark" marker fires RepairVFX -> the server adds generator progress.
    -- The EX buries the character, which means the server may refuse the session (the
    -- character is not really standing on the repair point). This burst reproduces the
    -- game's own repair EXACTLY for a short moment, so the generator really gets repaired
    -- instead of the character staying buried under it forever.
    local function exRepairBurst(myChar, myHrp, pt, remotes, timeoutSec)
        if not myChar or not myHrp or not pt or not pt.Parent then return false end
        if not claimRepairOwner("EX", 2.5) then
            return false
        end
        if not remotes or not remotes.Generator or not remotes.Generator:FindFirstChild("RepairEvent") then
            return false
        end
        local deadline = tick() + (tonumber(timeoutSec) or 6.0)
        local reqId = HttpService:GenerateGUID(false)
        ghostEXRepairRequestId = reqId
        -- Stand exactly ON the repair point and anchor like the game does.
        pcall(function()
            myHrp.CFrame = CFrame.new(pt.Position)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.Anchored = true
        end)
        ghostEXHoldPos = pt.Position
        pcall(function()
            remotes.Generator.RepairEvent:FireServer(pt, true, nil, reqId, myChar)
        end)
        if vdESPState.applyGameRepairAttributes then
            vdESPState.applyGameRepairAttributes(myChar, reqId, true)
        else
            pcall(function() myChar:SetAttribute("isRepairing", true) end)
        end
        exSetDoingActionTag(true)
        exStartRepairAnimation(pt, false, "EX")
        local lastProg = -1
        local progressed = false
        while tick() < deadline do
            if not checkEXActive() or not pt.Parent then break end
            if isCharacterHooked(myChar) or isCharacterKnocked(myChar)
                or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                break
            end
            pcall(function()
                myHrp.CFrame = CFrame.new(pt.Position)
                myHrp.Anchored = true
            end)
            local done, prog = isGeneratorCompleted(pt)
            prog = tonumber(prog) or 0
            if prog > lastProg + 0.01 then
                lastProg = prog
                progressed = true
            end
            if done then
                -- The generator reached 100% -> the burst is finished.
                pcall(function()
                    remotes.Generator.RepairEvent:FireServer(pt, false, nil, reqId, myChar)
                end)
                if vdESPState.applyGameRepairAttributes then
                    vdESPState.applyGameRepairAttributes(myChar, nil, false)
                end
                break
            end
            pcall(function()
                if remotes.Generator:FindFirstChild("RepairVFX") then
                    remotes.Generator.RepairVFX:FireServer()
                end
            end)
            claimRepairOwner("EX", 2.5)
            task.wait(0.1)
        end
        pcall(function()
            if myHrp then
                myHrp.Anchored = false
            end
        end)
        releaseRepairOwner("EX")
        exStopRepairAnimation("EX")
        exSetDoingActionTag(false)
        return progressed
    end

    -- SURFACE REPAIR (v1.49) - the actual fix for "it only goes underground and never
    -- repairs the generator".
    --
    -- Ground truth (VIOLENCE_DISTRICT_REFERENCE.md + game dump v2.lua):
    --   * `RepairEvent:FireServer(genPoint, true, nil, requestId, char)` starts a repair.
    --   * The server validates the repair against the REAL character position; the game's
    --     own controller force-stops it when the character drifts more than
    --     GENERATOR_DETECTION_RADIUS + 1 studs away (dump 70752 / 72904).
    --   * The game's own repair position IS the repair point (dump 73120).
    --   * The repair animation's "spark" marker fires `RepairVFX:FireServer()` (dump 76338)
    --     and THAT is what the server turns into generator progress.
    --
    -- The old EX buried the character UNDER the generator first and only then tried to
    -- repair, so the repair session was rejected every single time - the player saw the
    -- character disappear under the floor while the generator stayed at 0%.
    --
    -- v1.49 behaviour: while the Killer is FAR away the EX repairs the generator in the
    -- open, exactly like a normal player (anchored on the repair point, game-faithful
    -- attributes, repair animation + RepairVFX heartbeat + Great skillcheck bonus).
    -- The moment the Killer comes closer than the configured distance the repair is
    -- released and the EX dives underground again.
    --
    -- Returns: "done" (generator completed), "interrupted" (Killer close / external
    -- interrupt -> the caller falls back to the underground path) or "failed".
    local function exRunSurfaceRepair(myChar, myHrp, pt, genModel, remotes, killDist)
        if not myChar or not myHrp or not pt or not pt.Parent then return "failed" end
        -- v1.50: only ONE repair feature may drive the character at a time (the plain
        -- "Auto Repair Generator" is often enabled as well and both used to teleport
        -- the character between two generators and fire two repair sessions).
        if not claimRepairOwner("EX", 2.5) then
            return "interrupted"
        end
        if not remotes or not remotes.Generator or not remotes.Generator:FindFirstChild("RepairEvent") then
            return "failed"
        end
        killDist = tonumber(killDist) or 60
        if exKillerDistanceTo(pt.Position) <= killDist then
            return "interrupted"
        end

        -- 1) Stand ON the repair point (the game's own repair position).
        local surfPos = exSurfaceRepairPos(pt)
        if not surfPos then return "failed" end
        ghostEXSurfaceMode = true
        ghostEXSurfacePos = surfPos
        ghostEXHoldPos = surfPos
        vdESPState.ghostEXSurfaceMode = true
        local arrived = true
        if vdESPState.microTransitTo then
            arrived = vdESPState.microTransitTo(myChar, myHrp, surfPos, function()
                return checkEXActive()
                    and pt.Parent
                    and not isCharacterHooked(myChar)
                    and not isCharacterKnocked(myChar)
                    and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
            end, false, 4.0)
        end
        if not arrived or (myHrp.Position - surfPos).Magnitude > 4.0 then
            -- Direct placement fallback (short distances always succeed).
            pcall(function()
                myHrp.CFrame = CFrame.new(surfPos)
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
            end)
        end

        -- 2) Start the repair session exactly like the game does.
        local reqId = HttpService:GenerateGUID(false)
        ghostEXRepairRequestId = reqId
        -- The movement bypass (noclip attributes) must be OFF while the character repairs
        -- in the open - the server has to track the character at the repair point, otherwise
        -- the repair session is rejected because the character is not really there.
        if vdESPState.setMovementBypass then
            pcall(function() vdESPState.setMovementBypass(myChar, false) end)
        end
        -- Full collision restore: the character must look and behave like a normal survivor
        -- while it repairs in the open (the Killer has to be able to reach it).
        pcall(function()
            for _, part in ipairs(myChar:GetDescendants()) do
                if part:IsA("BasePart") and not part.CanCollide then
                    part.CanCollide = true
                end
            end
        end)
        pcall(function()
            myHrp.CFrame = CFrame.new(surfPos)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.Anchored = true
        end)
        exSetDoingActionTag(true)
        if vdESPState.applyGameRepairAttributes then
            vdESPState.applyGameRepairAttributes(myChar, reqId, true)
        else
            pcall(function() myChar:SetAttribute("isRepairing", true) end)
        end
        pcall(function()
            remotes.Generator.RepairEvent:FireServer(pt, true, nil, reqId, myChar)
        end)
        exStartRepairAnimation(pt, false, "EX")

        -- 3) Keep the session alive until the generator is done (or we must run).
        local result = "failed"
        local deadline = tick() + (tonumber(vdESPState.exSurfaceRepairSeconds) or 150)
        local lastReassert = 0
        local lastPulse = 0
        local lastVFX = 0
        -- Progress watchdog: if the generator does not move at all for a while the server
        -- clearly refuses the session - bail out instead of standing there forever.
        local stallLimit = tonumber(vdESPState.exSurfaceStallSeconds) or 14
        local lastProg = tonumber(select(2, isGeneratorCompleted(pt))) or 0
        local lastProgTime = tick()
        while checkEXActive() and pt.Parent and tick() < deadline do
            if isCharacterHooked(myChar) or isCharacterKnocked(myChar)
                or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                result = "interrupted"
                break
            end
            if vdESPState.ghostEXPaused then
                result = "interrupted"
                break
            end
            -- The Killer came close -> release the repair and hide underground again.
            if exKillerDistanceTo(pt.Position) <= killDist then
                result = "interrupted"
                break
            end
            -- Another Survivor feature is ACTIVELY driving the character right now
            -- (Auto Flee / Rescue EX / Auto Lever EX own the position) -> release the
            -- repair and let that feature run.
            if isYieldingHoldOnly() then
                result = "interrupted"
                break
            end

            -- Hold the repair position (the game's own controller anchors the HRP too).
            pcall(function()
                if (myHrp.Position - surfPos).Magnitude > 0.35 then
                    myHrp.CFrame = CFrame.new(surfPos)
                end
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                if not myHrp.Anchored then myHrp.Anchored = true end
            end)

            local done, progNow = isGeneratorCompleted(pt)
            if done then
                result = "done"
                break
            end
            progNow = tonumber(progNow) or 0
            if progNow > lastProg + 0.01 then
                lastProg = progNow
                lastProgTime = tick()
            elseif (tick() - lastProgTime) >= stallLimit then
                -- The server is not converting our repair into progress -> give this
                -- generator up and let the underground ladder / fallback handle it.
                result = "failed"
                break
            end

            -- The game's own client keeps clearing "isRepairing" on the character-local
            -- "CheckInterractable" script, so the repair state is re-asserted constantly
            -- (game dump v2.lua:72298 / 72743 -> 75276).
            if (tick() - lastReassert) >= 0.05 then
                lastReassert = tick()
                if vdESPState.applyGameRepairAttributes then
                    vdESPState.applyGameRepairAttributes(myChar, reqId, true)
                else
                    pcall(function() myChar:SetAttribute("isRepairing", true) end)
                end
            end

            if (tick() - lastPulse) >= ghostRepairPulseInterval then
                lastPulse = tick()
                claimRepairOwner("EX", 2.5)
                -- Keep the repair session alive on the server.
                pcall(function()
                    remotes.Generator.RepairEvent:FireServer(pt, true, nil, reqId, myChar)
                end)
                if vdESPState.applyGameRepairAttributes then
                    vdESPState.applyGameRepairAttributes(myChar, reqId, true)
                end
                -- Make sure the repair animation (and therefore its "spark" -> RepairVFX
                -- progress signal) keeps running.
                exStartRepairAnimation(pt, false, "EX")
                -- Great skillcheck bonus (+1% progression) - the same payload the game
                -- sends when a skillcheck is passed with a Great result.
                if remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
                    local sendGenModel = resolveGeneratorInstance(pt, genModel)
                    pcall(function()
                        remotes.Generator.SkillCheckResultEvent:FireServer(
                            "success",
                            1,
                            sendGenModel,
                            pt,
                            reqId,
                            { myChar.Name }
                        )
                    end)
                end
            end

            -- Progress heartbeat: the repair animation's "spark" marker fires
            -- `RepairVFX:FireServer()` (game dump v2.lua:76336-76339) - that fire is what
            -- the server converts into generator progress.
            if (tick() - lastVFX) >= 0.5 then
                lastVFX = tick()
                pcall(function()
                    if remotes.Generator:FindFirstChild("RepairVFX") then
                        remotes.Generator.RepairVFX:FireServer()
                    end
                end)
            end

            task.wait(0.05)
        end

        -- 4) Release the session (always - the game does the same when the repair ends).
        pcall(function()
            remotes.Generator.RepairEvent:FireServer(pt, false, nil, reqId, myChar)
        end)
        if vdESPState.applyGameRepairAttributes then
            vdESPState.applyGameRepairAttributes(myChar, nil, false)
        else
            pcall(function() myChar:SetAttribute("isRepairing", false) end)
        end
        exStopRepairAnimation("EX")
        exSetDoingActionTag(false)
        pcall(function()
            if myHrp then myHrp.Anchored = false end
        end)
        ghostEXSurfaceMode = false
        ghostEXSurfacePos = nil
        vdESPState.ghostEXSurfaceMode = false
        ghostEXHoldPos = nil
        -- v1.50: hand the character back so another repair feature can take over.
        releaseRepairOwner("EX")
        return result
    end

    local initialChar = player.Character
    local initialHrp = initialChar and initialChar:FindFirstChild("HumanoidRootPart")
    if not ghostEXOriginalCFrame and initialHrp then
        ghostEXOriginalCFrame = initialHrp.CFrame
    end

    local function computeTrueUndergroundGenPos(pt, genModel)
        -- Ladder rung drives the real depth below the repair point; rung 1 honours the slider.
        local maxDepth = vdESPState.maxRepairDepth or 3.2
        local ladderDepth = exCurrentDepth()
        -- BUG-2 (fix): the slider depth used to be clamped to 5.2-8.2 studs, i.e. ALWAYS
        -- outside the radius the server accepts (GENERATOR_DETECTION_RADIUS = 4 studs, 3D -
        -- game dump v2.lua:70752). The repair could therefore never start until the ladder had
        -- climbed 4 rungs. The depth is now capped at the acceptance radius from the start.
        local sliderDepth = math.clamp(tonumber(ghostEXActiveDepth or ghostDepthOffset) or maxDepth, 0.4, maxDepth)
        local desiredBelowPt
        local rung = vdESPState.repairDepthIndex or exDepthIdx
        if rung <= 1 then
            -- First rung: keep the user's configured underground depth (hidden from the Killer)
            desiredBelowPt = sliderDepth
        elseif ladderDepth <= 0 then
            -- Final rung: stand exactly on the repair point (game-equivalent repair position)
            desiredBelowPt = 0
        else
            desiredBelowPt = math.min(ladderDepth, sliderDepth)
            -- Small jitter breaks the server's cached position without losing reach
            local jitterSteps = { 0.0, 0.4, -0.4 }
            local jitter = jitterSteps[(ghostEXRetryDepthStep % 3) + 1] or 0.0
            desiredBelowPt = math.clamp(desiredBelowPt + jitter, 0.4, maxDepth)
        end
        if vdESPState.computeGenUndergroundPoint then
            local pos, fy = vdESPState.computeGenUndergroundPoint(pt, genModel, desiredBelowPt, ghostEXCurrentFloorY, maxDepth)
            if fy and not ghostEXCurrentFloorY then
                ghostEXCurrentFloorY = fy
            end
            return pos
        end
        return Vector3.new(pt.Position.X, pt.Position.Y - desiredBelowPt, pt.Position.Z)
    end

    local function enforceEXUndergroundPos(maxDistTolerance)
        if ghostEXTransiting or vdESPState.ghostEXPaused then return false end
        if vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro() then return false end
        local c = player.Character
        local hrp = c and c:FindFirstChild("HumanoidRootPart")
        local hum = c and c:FindFirstChildOfClass("Humanoid")
        local pt = currentGhostEXPoint
        if not hrp or not hum or hum.Health <= 0 then
            return false
        end
        if isCharacterHooked(c) or isCharacterKnocked(c) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(c)) then
            return false
        end

        local desiredPos = (pt and pt.Parent) and computeTrueUndergroundGenPos(pt, currentGhostEXModel) or ghostEXHoldPos
        -- SURFACE REPAIR MODE (v1.49): the character must stay ON the repair point while the
        -- EX repairs in the open - pulling it underground here would make the server reject
        -- the repair session (the character would no longer be at the repair point).
        if ghostEXSurfaceMode and ghostEXSurfacePos then
            desiredPos = ghostEXSurfacePos
        end
        if not desiredPos then
            return false
        end
        ghostEXHoldPos = desiredPos

        if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then
            vdESPState.lastServerAnchorTick = tick()
            if c:GetAttribute("AC_ServerAnchor") ~= nil then
                vdESPState.lastACAnchorTick = tick()
            end
        end

        local horizDrift = Vector3.new(hrp.Position.X - desiredPos.X, 0, hrp.Position.Z - desiredPos.Z).Magnitude
        local recentAnchor = (tick() - math.max(vdESPState.lastServerAnchorTick or 0, vdESPState.lastACAnchorTick or 0)) < 1.2
        if horizDrift > 10.5 and recentAnchor then
            -- Never fake-teleport Client POV while server rejected/anchored real body elsewhere
            ghostEXHoldPos = nil
            return false
        end

        if vdESPState.setMovementBypass then
            if not (ghostEXSurfaceMode and ghostEXSurfacePos) then
                vdESPState.setMovementBypass(c, true)
            end
        end

        -- SURFACE REPAIR MODE (v1.49): stay anchored ON the repair point (exactly the
        -- position the game's own repair uses, game dump v2.lua:73120) and keep the body
        -- solid, so the repair is accepted by the server and the Killer can still reach
        -- us - this is a normal-looking repair instead of hiding under the floor.
        if ghostEXSurfaceMode and ghostEXSurfacePos then
            -- (No per-frame GetDescendants sweep here: the collisions were restored once
            -- when the surface repair started - this hook only has to hold the position.)
            local sDist = (hrp.Position - desiredPos).Magnitude
            if sDist > 0.35 then
                pcall(function()
                    hrp.CFrame = CFrame.new(desiredPos)
                end)
            end
            pcall(function()
                hrp.AssemblyLinearVelocity = Vector3.zero
                hrp.AssemblyAngularVelocity = Vector3.zero
                if not hrp.Anchored then hrp.Anchored = true end
            end)
            return true
        end

        local tol = maxDistTolerance or 0.25
        local realDist = (hrp.Position - desiredPos).Magnitude
        if hrp.CanCollide then
            unlockGhostEXMotion(c, hrp, false, false)
        end
        if realDist > tol or hrp.Anchored then
            unlockGhostEXMotion(c, hrp, true, false)
            hrp.CFrame = CFrame.new(desiredPos)
            hrp.AssemblyLinearVelocity = Vector3.zero
            hrp.AssemblyAngularVelocity = Vector3.zero
            return false
        end
        hrp.AssemblyLinearVelocity = Vector3.zero
        hrp.AssemblyAngularVelocity = Vector3.zero
        return true
    end

    if ghostEXSteppedConn then
        pcall(function() ghostEXSteppedConn:Disconnect() end)
        ghostEXSteppedConn = nil
    end
    if ghostEXHeartbeatConn then
        pcall(function() ghostEXHeartbeatConn:Disconnect() end)
        ghostEXHeartbeatConn = nil
    end

    local function isPosYieldedByOtherFeature()
        if not vdESPState then return false end
        if vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking then return true end
        if vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking then return true end
        if vdESPState.rescueEXEnabled and (vdESPState.rescueEXWantsPriority or (not vdESPState.rescueEXPaused and vdESPState.rescueEXHoldPos ~= nil)) then
            return true
        end
        if (vdESPState.autoLeverEXEnabled or vdESPState.autoExitEXEnabled) and (vdESPState.autoLeverEXWantsPriority or (not vdESPState.autoLeverEXPaused and vdESPState.autoLeverEXHoldPos ~= nil)) then
            return true
        end
        return false
    end

    -- 1a. Pre-simulation Stepped physics override + NoClip bypass (guarantees Killer POV sees underground)
    ghostEXSteppedConn = RunService.Stepped:Connect(function()
        if not checkEXActive() then
            if ghostEXSteppedConn then
                pcall(function() ghostEXSteppedConn:Disconnect() end)
                ghostEXSteppedConn = nil
            end
            return
        end
        if not isPosYieldedByOtherFeature() then
            pcall(function()
                enforceEXUndergroundPos(0.25)
            end)
        end
    end)

    -- 1b. Post-simulation Heartbeat underground tether
    ghostEXHeartbeatConn = RunService.Heartbeat:Connect(function()
        if not checkEXActive() then
            if ghostEXHeartbeatConn then
                pcall(function() ghostEXHeartbeatConn:Disconnect() end)
                ghostEXHeartbeatConn = nil
            end
            return
        end
        if not isPosYieldedByOtherFeature() then
            pcall(function()
                enforceEXUndergroundPos(0.25)
            end)
        end
    end)

    -- (Stepped + Heartbeat handle pre/post-simulation underground locks cleanly without a redundant 3rd 0.0001s thread)

    -- 3. Main EX Generator Lock, Purple Marker & Repair Thread
    task.spawn(function()
        local trackedEXChar = nil
        local currentGenSlots = nil
        local currentSlotIdx = 1
        local repairFailCount = 0
        local teleportFailCount = 0

        while checkEXActive() do
            local iterOk = pcall(function()
                if (vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()) then
                    ghostEXTransiting = false
                    ghostEXHoldPos = nil
                    currentGhostEXPoint = nil
                    currentGhostEXModel = nil
                    currentGenSlots = nil
                    clearGhostEXGenMarker()
                    task.wait(0.35)
                    return
                end
                local myChar = player.Character
                if not myChar or not myChar:IsDescendantOf(workspace) then
                    ghostEXTransiting = true
                    currentGhostEXPoint = nil
                    currentGhostEXModel = nil
                    currentGenSlots = nil
                    ghostEXHoldPos = nil
                    ghostEXActiveDepth = nil
                    ghostEXCurrentFloorY = nil
                    repairFailCount = 0
                    teleportFailCount = 0
                    clearGhostEXGenMarker()
                    task.wait(0.2)
                    return
                end

                if trackedEXChar ~= myChar then
                    trackedEXChar = myChar
                    ghostEXTransiting = false
                    vdESPState.ghostEXPaused = false
                    ghostEXOriginalCFrame = nil
                    ghostEXHoldPos = nil
                    ghostEXActiveDepth = nil
                    exResetDepth()
                    ghostEXCurrentFloorY = nil
                    ghostEXRetryDepthStep = 0
                    repairFailCount = 0
                    teleportFailCount = 0
                    currentGhostEXPoint = nil
                    currentGhostEXModel = nil
                    currentGenSlots = nil
                    currentSlotIdx = 1
                    ghostEXRepairRequestId = nil
                    clearGhostEXGenMarker()
                end

                local hum = myChar:FindFirstChildOfClass("Humanoid")
                local myHrp = myChar:FindFirstChild("HumanoidRootPart")
                if not myHrp or not hum or hum.Health <= 0 then
                    ghostEXTransiting = true
                    ghostEXHoldPos = nil
                    ghostEXActiveDepth = nil
                    ghostEXCurrentFloorY = nil
                    currentGhostEXPoint = nil
                    currentGhostEXModel = nil
                    currentGenSlots = nil
                    repairFailCount = 0
                    teleportFailCount = 0
                    clearGhostEXGenMarker()
                    task.wait(0.2)
                    return
                end

                if isCharacterHooked(myChar) or isCharacterKnocked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                    ghostEXTransiting = true
                    ghostEXHoldPos = nil
                    ghostEXActiveDepth = nil
                    ghostEXCurrentFloorY = nil
                    currentGhostEXPoint = nil
                    currentGhostEXModel = nil
                    currentGenSlots = nil
                    clearGhostEXGenMarker()
                    unlockGhostEXMotion(myChar, myHrp, false, true)
                    if vdESPState.setMovementBypass then
                        vdESPState.setMovementBypass(myChar, false)
                    end
                    task.wait(0.2)
                    return
                end

                if not ghostEXOriginalCFrame then
                    ghostEXOriginalCFrame = myHrp.CFrame
                end

                -- ============================================================
                -- SURFACE REPAIR (v1.49) - "auto fix generator" actually fixes.
                -- While the Killer is far away the generator is repaired in the OPEN,
                -- exactly the way a normal player repairs it (standing on the repair
                -- point). Only when the Killer comes close does the EX dive underground.
                -- Before v1.49 the EX buried the character FIRST and tried to repair from
                -- under the floor - the server rejected every session (the character was
                -- not at the repair point), so the player only ever saw the character
                -- disappear underground while the generator stayed at 0%.
                -- ============================================================
                if vdESPState.exSurfaceRepairEnabled ~= false and not vdESPState.ghostEXPaused then
                    local surfPt = currentGhostEXPoint
                    local surfModel = currentGhostEXModel
                    if not surfPt or not surfPt.Parent then
                        -- Nothing locked yet -> look at the nearest unfinished generator.
                        local peekPt, peekModel = findNearestGeneratorSlotsEX()
                        surfPt = peekPt
                        surfModel = peekModel
                    end
                    if surfPt and surfPt.Parent then
                        local killDist = tonumber(vdESPState.exSurfaceKillDistance) or 60
                        if exKillerDistanceTo(surfPt.Position) > killDist then
                            local remotesSurf = getVDRemotes()
                            local _, surfProg = isGeneratorCompleted(surfPt)
                            WindUI:Notify({
                                Title = "🟣 Ghost Gen EX",
                                Content = string.format("🔧 Repairing on the surface [%.0f%%] (Killer is far away)", tonumber(surfProg) or 0),
                                Duration = 2
                            })
                            local surfRes = exRunSurfaceRepair(myChar, myHrp, surfPt, surfModel, remotesSurf, killDist)
                            if surfRes == "done" then
                                -- The generator reached 100% -> release it and pick the next one.
                                completedGenerators[surfPt] = true
                                if surfModel then
                                    completedGenerators[surfModel] = true
                                end
                                clearGhostEXGenMarker()
                                currentGhostEXPoint = nil
                                currentGhostEXModel = nil
                                currentGenSlots = nil
                                ghostEXHoldPos = nil
                                ghostEXActiveDepth = nil
                                ghostEXCurrentFloorY = nil
                                ghostEXRetryDepthStep = 0
                                exResetDepth()
                                repairFailCount = 0
                                teleportFailCount = 0
                                WindUI:Notify({
                                    Title = "🟣 Ghost Gen EX",
                                    Content = "✅ Generator repaired (surface). Picking next nearest...",
                                    Duration = 2
                                })
                                task.wait(0.15)
                                return
                            end
                            -- "interrupted" -> the Killer is close: fall through to the
                            -- underground lock (the character hides again).
                        end
                    end
                end

                -- Pick nearest unfinished generator only when not already locked onto one
                if not currentGhostEXPoint or not currentGhostEXPoint.Parent or isGeneratorCompleted(currentGhostEXPoint) then
                    ghostEXActiveDepth = nil
                    exResetDepth()
                    ghostEXCurrentFloorY = nil
                    ghostEXRetryDepthStep = 0
                    repairFailCount = 0
                    local nextPt, nextModel, nextSlots = findNearestGeneratorSlotsEX()
                    if not nextPt or not nextModel then
                        ghostEXTransiting = false
                        clearGhostEXGenMarker()
                        currentGhostEXPoint = nil
                        currentGhostEXModel = nil
                        currentGenSlots = nil
                        ghostEXHoldPos = nil
                        WindUI:Notify({ Title = "⚡ Ghost Gen EX", Content = "All generators 100% completed!", Duration = 3 })
                        if ghostAutoReturn and ghostEXOriginalCFrame and myHrp then
                            if vdESPState.microTransitTo then
                                vdESPState.microTransitTo(myChar, myHrp, ghostEXOriginalCFrame.Position, checkEXActive, false)
                            end
                            unlockGhostEXMotion(myChar, myHrp, true, true)
                            myHrp.CFrame = ghostEXOriginalCFrame
                            myHrp.AssemblyLinearVelocity = Vector3.zero
                            myHrp.AssemblyAngularVelocity = Vector3.zero
                            ghostEXOriginalCFrame = nil
                        else
                            unlockGhostEXMotion(myChar, myHrp, true, true)
                        end
                        if vdESPState.setMovementBypass then
                            vdESPState.setMovementBypass(myChar, false)
                        end
                        task.wait(2.0)
                        return
                    end

                    if isBlockedByStandaloneAutoFlee(nextPt, myHrp, 6) then
                        ghostEXTransiting = false
                        ghostEXHoldPos = nil
                        currentGhostEXPoint = nil
                        currentGhostEXModel = nil
                        currentGenSlots = nil
                        clearGhostEXGenMarker()
                        if not isYieldingHoldOnly() then
                            unlockGhostEXMotion(myChar, myHrp, false, true)
                        end
                        task.wait(0.10)
                        return
                    end

                    -- Compute floor-buried underground destination & micro-transit BEFORE turning on position lock
                    ghostEXTransiting = true
                    currentGhostEXPoint = nil
                    ghostEXHoldPos = nil
                    ghostEXCurrentFloorY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(nextPt.Position.X, nextPt.Position.Y, nextPt.Position.Z, nextModel) or nil
                    local initDestPos = computeTrueUndergroundGenPos(nextPt, nextModel)

                    local arrived = true
                    if vdESPState.microTransitTo then
                        arrived = vdESPState.microTransitTo(myChar, myHrp, initDestPos, function()
                            return checkEXActive()
                                and nextPt.Parent
                                and not isBlockedByStandaloneAutoFlee(nextPt, myHrp)
                                and not isCharacterKnocked(myChar)
                                and not isCharacterHooked(myChar)
                                and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
                        end, true, 6.5)
                    end
                    if not checkEXActive() or not nextPt.Parent or isBlockedByStandaloneAutoFlee(nextPt, myHrp) or isCharacterKnocked(myChar) or isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                        ghostEXTransiting = false
                        return
                    end
                    if not arrived or (myHrp.Position - initDestPos).Magnitude > 6.5 then
                        ghostEXTransiting = false
                        ghostEXHoldPos = nil
                        teleportFailCount = teleportFailCount + 1
                        unlockGhostEXMotion(myChar, myHrp, true, not isYieldingHoldOnly())
                        if vdESPState.setMovementBypass then
                            vdESPState.setMovementBypass(myChar, false)
                        end
                        if teleportFailCount >= 2 then
                            vdESPState.ghostEXPaused = true
                            local pauseEnd = tick() + 2.0
                            while tick() < pauseEnd and checkEXActive() and not isCharacterKnocked(myChar) and not isCharacterHooked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) do
                                task.wait(0.05)
                            end
                            teleportFailCount = 0
                            ghostEXRetryDepthStep = 0
                            vdESPState.ghostEXPaused = false
                        else
                            ghostEXRetryDepthStep = (ghostEXRetryDepthStep + 1) % 3
                            task.wait(0.12)
                        end
                        return
                    end

                    teleportFailCount = 0
                    currentGhostEXPoint = nextPt
                    currentGhostEXModel = nextModel
                    currentGenSlots = nextSlots or { nextPt }
                    currentSlotIdx = 1
                    ghostEXHoldPos = initDestPos
                    ghostEXTransiting = false
                end

                if isBlockedByStandaloneAutoFlee(currentGhostEXPoint, myHrp) then
                    local oldModel = currentGhostEXModel
                    ghostEXHoldPos = nil
                    currentGhostEXPoint = nil
                    currentGhostEXModel = nil
                    currentGenSlots = nil
                    clearGhostEXGenMarker()
                    if not isYieldingHoldOnly() then
                        local altPt = findNearestGeneratorSlotsEX(oldModel)
                        local safeRange = tonumber(vdESPState and vdESPState.autoFleeDistance) or 100
                        local kNow = getKiller and getKiller()
                        local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart")
                        if altPt and (not kHrpNow or (altPt.Position - kHrpNow.Position).Magnitude > safeRange + 5) then
                            unlockGhostEXMotion(myChar, myHrp, true, false)
                            return
                        end
                        unlockGhostEXMotion(myChar, myHrp, false, true)
                    end
                    task.wait(0.08)
                    return
                end

                local targetPoint = currentGhostEXPoint
                local genModel = currentGhostEXModel
                setGhostEXGenMarker(genModel, targetPoint)

                local remotes = getVDRemotes()
                if not remotes.Generator or not remotes.Generator:FindFirstChild("RepairEvent") then
                    task.wait(0.5)
                    return
                end

                local genName = (genModel and genModel.Name) or "Generator"
                local _, currentProg = isGeneratorCompleted(targetPoint)
                WindUI:Notify({
                    Title = "🟣 Ghost Gen EX",
                    Content = string.format("Locked onto safest %s [%.0f%%] (Purple Marker)", genName, currentProg or 0),
                    Duration = 2
                })

                -- Wait underground until real position matches AND server position replication settles (~0.12s)
                local function settleUndergroundForServer(pt)
                    ghostEXCurrentFloorY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(pt.Position.X, pt.Position.Y, pt.Position.Z, genModel) or ghostEXCurrentFloorY
                    local dPos = computeTrueUndergroundGenPos(pt, genModel)
                    ghostEXHoldPos = dPos
                    local okTransit = true
                    if myHrp and (myHrp.Position - dPos).Magnitude > 6.5 and vdESPState.microTransitTo then
                        ghostEXTransiting = true
                        okTransit = vdESPState.microTransitTo(myChar, myHrp, dPos, function()
                            return checkEXActive()
                                and pt.Parent
                                and not isBlockedByStandaloneAutoFlee(pt, myHrp)
                                and not isCharacterKnocked(myChar)
                                and not isCharacterHooked(myChar)
                                and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
                        end, true, 6.5)
                        ghostEXTransiting = false
                    else
                        for _ = 1, 15 do
                            if not checkEXActive() or not pt.Parent then break end
                            if enforceEXUndergroundPos(0.25) then break end
                            task.wait(0.0001)
                        end
                    end
                    if not okTransit or not checkEXActive() or not pt.Parent or not myHrp or myHrp.Anchored or myChar:GetAttribute("AC_ServerAnchor") ~= nil or (myHrp.Position - dPos).Magnitude > 6.5 then
                        return false
                    end
                    -- Hold pinned underground for 0.14s so server receives updated CFrame BEFORE RepairEvent fires
                    local settleEnd = tick() + 0.14
                    while tick() < settleEnd and checkEXActive() and pt.Parent do
                        enforceEXUndergroundPos(0.20)
                        task.wait(0.0001)
                    end
                    return myHrp and not myHrp.Anchored and (myHrp.Position - dPos).Magnitude <= 6.5
                end

                local function beginEXRepairOnSlot(pt, curReqId)
                    -- The game marks the HumanoidRootPart with "doing action" while a
                    -- survivor repairs. The EX used to strip that tag right before the
                    -- RepairEvent, so the server never saw the "repairing" marker.
                    exSetDoingActionTag(true)
                    local actualModel = resolveGeneratorInstance(pt, genModel)
                    lastCapturedGenModel = actualModel
                    lastCapturedGenPoint = pt
                    lastCapturedRepairRequestId = curReqId

                    pcall(function()
                        remotes.Generator.RepairEvent:FireServer(pt, true, nil, curReqId, myChar)
                    end)
                    -- Mirror the game's own repair state protocol (dump 73094 / 73129)
                    if vdESPState.applyGameRepairAttributes then
                        vdESPState.applyGameRepairAttributes(myChar, curReqId, true)
                    else
                        myChar:SetAttribute("isRepairing", true)
                    end
                    -- Play the repair animation ourselves and mirror the game's
                    -- "spark" -> RepairVFX chain (dump 76336-76339): that fire is the
                    -- progress signal the server turns into generator progress.
                    exStartRepairAnimation(pt, false, "EX")
                    return actualModel
                end

                if not settleUndergroundForServer(targetPoint) then
                    if not checkEXActive() or not targetPoint.Parent then return end
                    teleportFailCount = teleportFailCount + 1
                    ghostEXHoldPos = nil
                    unlockGhostEXMotion(myChar, myHrp, true, not isYieldingHoldOnly())
                    if vdESPState.setMovementBypass then
                        vdESPState.setMovementBypass(myChar, false)
                    end
                    if teleportFailCount >= 2 then
                        vdESPState.ghostEXPaused = true
                        local pauseEnd = tick() + 2.0
                        while tick() < pauseEnd and checkEXActive() and not isCharacterHooked(myChar) and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) do
                            task.wait(0.05)
                        end
                        teleportFailCount = 0
                        ghostEXRetryDepthStep = 0
                        vdESPState.ghostEXPaused = false
                    else
                        ghostEXRetryDepthStep = (ghostEXRetryDepthStep + 1) % 3
                        task.wait(0.12)
                    end
                    return
                end
                teleportFailCount = 0
                if not checkEXActive() or not targetPoint.Parent or isBlockedByStandaloneAutoFlee(targetPoint, myHrp) then return end

                local requestId = HttpService:GenerateGUID(false)
                ghostEXRepairRequestId = requestId
                local actualGenModel = beginEXRepairOnSlot(targetPoint, requestId)

                local lastPulseSent = 0
                local lastReassertTick = 0
                local lastObservedProg = currentProg or 0
                local lastProgressTime = tick()

                -- Stay STRICTLY locked on current generator until 100% done
                while checkEXActive() and currentGhostEXPoint == targetPoint and targetPoint.Parent do
                    if isCharacterHooked(myChar) or isCharacterKnocked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                        break
                    end

                    if isBlockedByStandaloneAutoFlee(targetPoint, myHrp) then
                        pcall(function()
                            remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                            if myHrp then CollectionService:RemoveTag(myHrp, "doing action") end
                            CollectionService:RemoveTag(myChar, "doing action")
                        end)
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, nil, false)
                        else
                            myChar:SetAttribute("isRepairing", false)
                        end
                        clearGhostEXGenMarker()
                        currentGhostEXPoint = nil
                        currentGhostEXModel = nil
                        currentGenSlots = nil
                        ghostEXHoldPos = nil
                        if not isYieldingHoldOnly() then
                            local altPt = findNearestGeneratorSlotsEX(genModel)
                            local safeRange = tonumber(vdESPState and vdESPState.autoFleeDistance) or 100
                            local kNow = getKiller and getKiller()
                            local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart")
                            local hasSafeAlt = altPt and (not kHrpNow or (altPt.Position - kHrpNow.Position).Magnitude > safeRange + 5)
                            unlockGhostEXMotion(myChar, myHrp, true, not hasSafeAlt)
                            if hasSafeAlt then
                                task.wait(0.05)
                            end
                        end
                        break
                    end

                    -- Condition 1: Generator Completed
                    local doneNow, progNow = isGeneratorCompleted(targetPoint)
                    progNow = progNow or 0
                    if doneNow or progNow >= 99.5 then
                        ghostEXTransiting = true
                        completedGenerators[targetPoint] = true
                        if genModel then completedGenerators[genModel] = true end
                        if actualGenModel then completedGenerators[actualGenModel] = true end
                        if currentGenSlots then
                            for _, sp in ipairs(currentGenSlots) do
                                completedGenerators[sp] = true
                            end
                        end
                        pcall(function()
                            remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                        end)
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, nil, false)
                        else
                            myChar:SetAttribute("isRepairing", false)
                        end
                        clearGhostEXGenMarker()
                        currentGhostEXPoint = nil
                        currentGhostEXModel = nil
                        currentGenSlots = nil
                        ghostEXHoldPos = nil
                        ghostEXRepairRequestId = nil
                        ghostEXActiveDepth = nil
                        exResetDepth()
                        ghostEXCurrentFloorY = nil
                        ghostEXRetryDepthStep = 0
                        repairFailCount = 0
                        teleportFailCount = 0
                        WindUI:Notify({ Title = "🟣 Ghost Gen EX", Content = "✅ " .. genName .. " Fixed 100%! Picking next nearest...", Duration = 2 })
                        task.wait(0.08)
                        break
                    end

                    -- Watchdog: ADAPTIVE DEPTH LADDER -> 2-Fail -> 2s Cooldown Pause System
                    if progNow > (lastObservedProg + 0.01) then
                        lastObservedProg = progNow
                        lastProgressTime = tick()
                        repairFailCount = 0
                    elseif (tick() - lastProgressTime) >= 1.2 then
                        lastProgressTime = tick()
                        if exStepShallower() then
                            -- The server validates the repair against our REAL character position.
                            -- Step one rung SHALLOWER (closer to the repair point) and re-request
                            -- the repair with a FRESH requestId instead of idling underground with
                            -- no progress. The shared settle block below moves the character to
                            -- the new depth and starts a brand new repair session.
                            ghostEXActiveDepth = exCurrentDepth()
                            pcall(function()
                                remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                            end)
                            if vdESPState.applyGameRepairAttributes then
                                vdESPState.applyGameRepairAttributes(myChar, nil, false)
                            end
                        else
                            repairFailCount = repairFailCount + 1
                            pcall(function()
                                remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                            end)
                            if vdESPState.applyGameRepairAttributes then
                                vdESPState.applyGameRepairAttributes(myChar, nil, false)
                            end
                            task.wait(0.05)
                            if not checkEXActive() or currentGhostEXPoint ~= targetPoint or not targetPoint.Parent then break end

                            if repairFailCount >= 2 then
                                -- BUG-3 (v1.48): the depth ladder is EXHAUSTED - the generator did
                                -- not progress even while the character stood ON the repair
                                -- point (the game's own repair position, dump 73120).
                                -- Before releasing the generator, the EX now runs ONE
                                -- protocol-faithful repair burst (the game's own startRepair
                                -- recipe: anchored on the repair point + repair animation +
                                -- RepairVFX heartbeat). Without it the EX simply released the
                                -- generator, re-buried itself and repeated forever, so the
                                -- player was left with an unrepaired generator and a character
                                -- stuck under the floor ("stays underground doing nothing").
                                local burstOk = false
                                if vdESPState.exSurfaceBurstEnabled ~= false then
                                    vdESPState.ghostEXPaused = true
                                    burstOk = exRepairBurst(myChar, myHrp, targetPoint, remotes,
                                        tonumber(vdESPState.exSurfaceBurstSeconds) or 25)
                                    vdESPState.ghostEXPaused = false
                                end
                                if burstOk then
                                    -- The generator was repaired (or is being repaired) from the
                                    -- surface: release the slot and let the EX pick the next one.
                                    lastObservedProg = 100
                                    lastProgressTime = tick()
                                    repairFailCount = 0
                                    clearGhostEXGenMarker()
                                    currentGhostEXPoint = nil
                                    currentGhostEXModel = nil
                                    currentGenSlots = nil
                                    ghostEXActiveDepth = nil
                                    ghostEXRepairRequestId = nil
                                    ghostEXHoldPos = nil
                                    exResetDepth()
                                    task.wait(0.1)
                                    break
                                end
                                -- Nothing worked -> release the generator so the EX moves on.
                                vdESPState.ghostEXPaused = true
                                ghostEXHoldPos = nil
                                unlockGhostEXMotion(myChar, myHrp, true, true)
                                if vdESPState.setMovementBypass then
                                    vdESPState.setMovementBypass(myChar, false)
                                end
                                pcall(function()
                                    remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                                end)
                                if vdESPState.applyGameRepairAttributes then
                                    vdESPState.applyGameRepairAttributes(myChar, nil, false)
                                end
                                clearGhostEXGenMarker()
                                currentGhostEXPoint = nil
                                currentGhostEXModel = nil
                                currentGenSlots = nil
                                ghostEXActiveDepth = nil
                                ghostEXRetryDepthStep = 0
                                repairFailCount = 0
                                teleportFailCount = 0
                                exResetDepth()
                                local pauseEnd = tick() + 1.0
                                while tick() < pauseEnd and checkEXActive() and not isCharacterHooked(myChar) and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) do
                                    task.wait(0.05)
                                end
                                vdESPState.ghostEXPaused = false
                                break
                            else
                                -- Rotate to an unoccupied slot on the SAME locked generator model & step depth margin safely
                                if currentGenSlots and #currentGenSlots > 1 then
                                    local chosenSlot = nil
                                    for offset = 1, #currentGenSlots do
                                        local tryIdx = ((currentSlotIdx - 1 + offset) % #currentGenSlots) + 1
                                        local candSlot = currentGenSlots[tryIdx]
                                        if candSlot and candSlot.Parent and not isGenSlotBusy(candSlot, myChar) then
                                            currentSlotIdx = tryIdx
                                            chosenSlot = candSlot
                                            break
                                        end
                                    end
                                    if not chosenSlot then
                                        currentSlotIdx = (currentSlotIdx % #currentGenSlots) + 1
                                        chosenSlot = currentGenSlots[currentSlotIdx]
                                    end
                                    if chosenSlot and chosenSlot.Parent then
                                        targetPoint = chosenSlot
                                        currentGhostEXPoint = chosenSlot
                                    end
                                end
                            end
                            ghostEXRetryDepthStep = (ghostEXRetryDepthStep + 1) % 3
                        end

                        if not settleUndergroundForServer(targetPoint) then
                            teleportFailCount = teleportFailCount + 1
                            if teleportFailCount >= 2 then
                                vdESPState.ghostEXPaused = true
                                ghostEXHoldPos = nil
                                unlockGhostEXMotion(myChar, myHrp, true, true)
                                if vdESPState.setMovementBypass then
                                    vdESPState.setMovementBypass(myChar, false)
                                end
                                local pauseEnd = tick() + 2.0
                                while tick() < pauseEnd and checkEXActive() and not isCharacterHooked(myChar) and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) do
                                    task.wait(0.05)
                                end
                                teleportFailCount = 0
                                vdESPState.ghostEXPaused = false
                            end
                            break
                        end
                        teleportFailCount = 0
                        requestId = HttpService:GenerateGUID(false)
                        ghostEXRepairRequestId = requestId
                        actualGenModel = beginEXRepairOnSlot(targetPoint, requestId)
                        lastProgressTime = tick()
                        lastPulseSent = 0
                    end

                    -- Maintain purple highlight & fire periodic repair + Great skillcheck progression pulses
                    if not checkEXActive() or isBlockedByStandaloneAutoFlee(targetPoint, myHrp) then
                        pcall(function()
                            remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                            if myHrp then CollectionService:RemoveTag(myHrp, "doing action") end
                            CollectionService:RemoveTag(myChar, "doing action")
                        end)
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, nil, false)
                        else
                            myChar:SetAttribute("isRepairing", false)
                        end
                        clearGhostEXGenMarker()
                        currentGhostEXPoint = nil
                        currentGhostEXModel = nil
                        currentGenSlots = nil
                        ghostEXHoldPos = nil
                        if not isYieldingHoldOnly() then
                            local altPt = findNearestGeneratorSlotsEX(genModel)
                            local safeRange = tonumber(vdESPState and vdESPState.autoFleeDistance) or 100
                            local kNow = getKiller and getKiller()
                            local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart")
                            local hasSafeAlt = altPt and (not kHrpNow or (altPt.Position - kHrpNow.Position).Magnitude > safeRange + 5)
                            unlockGhostEXMotion(myChar, myHrp, true, not hasSafeAlt)
                            if hasSafeAlt then
                                task.wait(0.05)
                            end
                        end
                        break
                    end
                    setGhostEXGenMarker(genModel, targetPoint)
                    -- The game's own client keeps clearing "isRepairing" on the character-local
                    -- "CheckInterractable" script (stopRepair is invoked from
                    -- dispatchCascadeRelease / the release path, game dump v2.lua:72298 and
                    -- 72743). The repair animation - and therefore the only progress signal
                    -- `RepairVFX:FireServer()` (dump 76338) - is only played when that
                    -- attribute is true when the server's RepairAnim arrives (dump 75276),
                    -- so the repair state is re-asserted several times per second.
                    if (tick() - lastReassertTick) >= 0.05 then
                        lastReassertTick = tick()
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, requestId, true)
                        end
                    end
                    if (tick() - lastPulseSent) >= ghostRepairPulseInterval then
                        lastPulseSent = tick()
                        pcall(function()
                            remotes.Generator.RepairEvent:FireServer(targetPoint, true, nil, requestId, myChar)
                        end)
                        -- Re-assert the game's repair state protocol on every pulse
                        if vdESPState.applyGameRepairAttributes then
                            vdESPState.applyGameRepairAttributes(myChar, requestId, true)
                        else
                            myChar:SetAttribute("isRepairing", true)
                        end
                        -- Make sure the repair animation is running (the game's controller
                        -- only plays it when the server delivers a matching RepairAnim).
                        exStartRepairAnimation(targetPoint, false, "EX")
                        -- v1.50: keep the repair ownership alive for the whole repair.
                        claimRepairOwner("EX", 2.5)
                        -- PROGRESS HEARTBEAT (game dump v2.lua:76336-76339)
                        -- The repair animation's "spark" marker fires `RepairVFX:FireServer()`.
                        -- That fire is what the server converts into generator progress, so it
                        -- is mirrored here as well - the animation marker is not guaranteed to
                        -- fire while the character is standing at an unusual depth.
                        if (tick() - ghostEXLastVFXFire) >= 0.5 then
                            ghostEXLastVFXFire = tick()
                            if remotes.Generator:FindFirstChild("RepairVFX") then
                                pcall(function()
                                    remotes.Generator.RepairVFX:FireServer()
                                end)
                            end
                        end
                        if remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
                            local sendGenModel = resolveGeneratorInstance(targetPoint, actualGenModel or genModel)
                            pcall(function()
                                remotes.Generator.SkillCheckResultEvent:FireServer(
                                    "success",
                                    1,
                                    sendGenModel,
                                    targetPoint,
                                    requestId,
                                    { player.Name }
                                )
                            end)
                        end
                    end

                    task.wait(0.02)
                end

                if currentGhostEXPoint == targetPoint then
                    pcall(function()
                        remotes.Generator.RepairEvent:FireServer(targetPoint, false, nil, requestId, myChar)
                    end)
                    if vdESPState.applyGameRepairAttributes then
                        vdESPState.applyGameRepairAttributes(myChar, nil, false)
                    else
                        myChar:SetAttribute("isRepairing", false)
                    end
                end
                -- Release the self-driven repair animation + the "doing action" marker
                -- whenever the repair of this generator ends.
                pcall(function() exStopRepairAnimation("EX") end)
                pcall(function() exSetDoingActionTag(false) end)
            end)

            if not iterOk then
                task.wait(0.05)
            end
            task.wait(0.0001)
        end

        stopGhostRepairEX()
    end)
end

vdESPState.ghostRepairEXToggle = V_SurvivorEXSection:Toggle({
    Title = "Underground Repair Generator EX",
    Description = "Fixes generators in the open while the Killer is far, dives underground when the Killer closes in, purple target & 2s reset after 2 fails",
    Default = false,
    Callback = function(v)
        ghostRepairEXEnabled = v
        if v then
            if ghostRepairEnabled then
                ghostRepairEnabled = false
                ghostRepairSession = ghostRepairSession + 1
                if stopGhostRepair then pcall(stopGhostRepair) end
            end
            if autoRepairEnabled then
                autoRepairEnabled = false
                repairSession = repairSession + 1
            end
            ghostEXOriginalCFrame = nil
            completedGenerators = {}
            startGhostRepairEXThread()
        else
            ghostRepairEXSession = ghostRepairEXSession + 1
            stopGhostRepairEX()
        end
    end
})

-- SAFETY NET FOR THE UNDERGROUND REPAIR (v1.48)
-- The server validates a repair against the REAL character position. If it refuses the
-- buried position, the EX would release the generator, bury itself again and repeat
-- forever - the player would sit under the floor while the generator never got fixed.
-- With this switch ON the EX performs ONE short, game-faithful repair burst (stand on
-- the repair point, anchored, repair animation + RepairVFX heartbeat) before it gives
-- up on that generator, so the generator really gets repaired.
vdESPState.exSurfaceBurstToggle = V_SurvivorEXSection:Toggle({
    Title = "EX Surface Repair Fallback",
    Description = "If the server rejects the buried repair, finish the generator once from the repair point (game-style) instead of staying underground",
    Default = true,
    Callback = function(v)
        vdESPState.exSurfaceBurstEnabled = (v == true)
    end
})
-- WindUI never runs the Callback at creation -> seed the flag explicitly.
vdESPState.exSurfaceBurstEnabled = true
vdESPState.exSurfaceBurstSeconds = 25

-- SURFACE REPAIR (v1.49) - the fix for "the EX only goes underground and never repairs
-- the generator".
--
-- The server validates a repair against the REAL character position: the repair is only
-- accepted while the character stands on the repair point (the game's own repair
-- position, game dump v2.lua:73120) and the game's controller force-stops it beyond
-- GENERATOR_DETECTION_RADIUS + 1 studs (dump 70752 / 72904).
-- With this switch ON the EX repairs the generator IN THE OPEN while the Killer is far
-- away and only dives underground when the Killer actually approaches.
vdESPState.exSurfaceRepairEnabled = true
vdESPState.exSurfaceKillDistance = 60
vdESPState.exSurfaceRepairSeconds = 150
vdESPState.exSurfaceStallSeconds = 14
vdESPState.exSurfaceRepairToggle = V_SurvivorEXSection:Toggle({
    Title = "EX Repair On Surface",
    Description = "Repair generators in the open while the Killer is far away (dives underground only when the Killer closes in)",
    Default = true,
    Callback = function(v)
        vdESPState.exSurfaceRepairEnabled = (v == true)
    end
})
V_SurvivorEXSection:Slider({
    Title = "EX Killer Safe Distance",
    Description = "Killer distance (studs) at which the EX stops the surface repair and hides underground (5 - 300, default 60)",
    Step = 1,
    Value = {
        Min = 5,
        Max = 300,
        Default = 60,
    },
    Callback = function(val)
        vdESPState.exSurfaceKillDistance = tonumber(val) or 60
    end
})
end)

-- ============================================================
-- 4C. AUTO LEVER EX & AUTO EXIT EX (Exit Gate Opener + Auto Escape)
-- ============================================================
pcall(function()
    local Players = game:GetService("Players")
    local RunService = game:GetService("RunService")
    local CollectionService = game:GetService("CollectionService")
    local HttpService = game:GetService("HttpService")
    local ReplicatedStorage = game:GetService("ReplicatedStorage")
    local localPlayer = Players.LocalPlayer or player

    local autoLeverOrigCFrame = nil
    local autoLeverHoldPos = nil
    local autoLeverPoint = nil
    local autoLeverModel = nil
    local autoLeverFloorY = nil
    local autoLeverRetryStep = 0
    local autoLeverTransiting = false
    local autoLeverSteppedConn = nil
    local autoLeverHeartbeatConn = nil
    local autoLeverAnimConn = nil
    local autoEscapeTimeConn = nil
    local lastServerLeverConfirm = 0
    local escapetimeTriggeredTick = 0
    local sessionCompletedLevers = {}
    local initialDoorY = {}
    local initialDoorCanCollide = {}
    local initialPartPos = {}
    local initialPartCollide = {}
    local initialDoorCenter = {}
    local gateWasEnabledPrompt = {}
    local savedPromptState = {}
    local unreadyLockoutUntil = 0
    local sawMultiGensLeft = false
    local engineRunning = false
    local lastExitNotifyTick = 0
    local leverCache = {
        lastGuiScanTick = 0,
        cachedGuiFixedGens = 0,
        activeMarkerHighlight = nil,
        cachedExitGates = {},
        lastGateCacheTick = 0,
        lastGateFallbackTick = 0,
        lastGenFallbackTick4C = 0,
        cachedFixedStatus = 0,
        cachedTotalGens = 0,
        lastFixedCheckTick = 0
    }

    local function isAnyLeverExitEnabled()
        return vdESPState and (vdESPState.autoLeverEXEnabled or vdESPState.autoExitEXEnabled) and scriptRunning
    end

    local function hasLocalEscaped(myChar)
        if not localPlayer or not myChar or not myChar.Parent then return true end
        if localPlayer:GetAttribute("HasEscaped") == true or localPlayer:GetAttribute("Escaped") == true then return true end
        if myChar:GetAttribute("HasEscaped") == true or myChar:GetAttribute("Escaped") == true then return true end
        if isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, localPlayer) then return true end
        return false
    end

    local function clearMarker()
        if leverCache.activeMarkerHighlight then
            pcall(function() leverCache.activeMarkerHighlight:Destroy() end)
            leverCache.activeMarkerHighlight = nil
        end
    end

    local function setMarker(gateModel, targetPart, isExitMode)
        local adornee = (gateModel and gateModel:IsA("Model") and gateModel) or targetPart
        if not adornee or not adornee.Parent then return end
        local fillCol = isExitMode and Color3.fromRGB(40, 255, 130) or Color3.fromRGB(0, 220, 255)
        local outCol = isExitMode and Color3.fromRGB(180, 255, 210) or Color3.fromRGB(160, 245, 255)
        local hl = adornee:FindFirstChild("AutoLeverEXHighlight")
        if not hl then
            clearMarker()
            hl = Instance.new("Highlight")
            hl.Name = "AutoLeverEXHighlight"
            hl.FillColor = fillCol
            hl.OutlineColor = outCol
            hl.FillTransparency = 0.25
            hl.OutlineTransparency = 0
            hl.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
            hl.Adornee = adornee
            hl.Parent = adornee
            leverCache.activeMarkerHighlight = hl
        else
            leverCache.activeMarkerHighlight = hl
            if hl.FillColor ~= fillCol then
                hl.FillColor = fillCol
                hl.OutlineColor = outCol
            end
        end
    end

    local function setLeverCollisionState(char, canCollideVal)
        if not char then return end
        for _, part in ipairs(char:GetDescendants()) do
            if part:IsA("BasePart") then
                part.CanCollide = canCollideVal
            end
        end
    end

    local function unlockMotion(char, hrp, restoreReturn, restoreCollision)
        autoLeverHoldPos = nil
        if vdESPState then vdESPState.autoLeverEXHoldPos = nil end
        if char then
            char:SetAttribute("isExiting", false)
            if restoreCollision ~= false then
                setLeverCollisionState(char, true)
                if vdESPState and vdESPState.setMovementBypass then
                    vdESPState.setMovementBypass(char, false)
                end
            end
            local hum = char:FindFirstChildOfClass("Humanoid")
            if hum then
                hum.PlatformStand = false
                if hum.Sit then hum.Sit = false end
            end
        end
        if hrp and hrp.Parent then
            hrp.AssemblyLinearVelocity = Vector3.zero
            hrp.AssemblyAngularVelocity = Vector3.zero
            if restoreReturn and autoLeverFloorY and hrp.Position.Y < (autoLeverFloorY - 0.5) then
                hrp.CFrame = CFrame.new(hrp.Position.X, autoLeverFloorY + 3.2, hrp.Position.Z)
            elseif restoreReturn and ghostAutoReturn and autoLeverOrigCFrame then
                hrp.CFrame = autoLeverOrigCFrame
            end
        end
        if restoreReturn then
            autoLeverOrigCFrame = nil
            autoLeverFloorY = nil
        end
    end

    local function isYieldedByOtherFeatures(myChar, targetObjOrPos, forExitWalk)
        if not myChar or not myChar:IsDescendantOf(workspace) then return true end
        if hasLocalEscaped(myChar) then return true end
        if (vdESPState and ((vdESPState.isActualKiller and vdESPState.isActualKiller()) or (vdESPState.isAnyKillerFeatureActive and vdESPState.isAnyKillerFeatureActive()))) or (isPlayerKiller and isPlayerKiller()) then return true end
        if vdESPState and vdESPState.detectRole and vdESPState.detectRole() ~= "Survivor" then return true end
        if isCharacterHooked and isCharacterHooked(myChar) then return true end
        if isCharacterKnocked and isCharacterKnocked(myChar) then return true end
        if vdESPState then
            if vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar) then return true end
            if vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking then return true end
            if vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking then return true end
            if vdESPState.rescueEXEnabled and (vdESPState.rescueEXWantsPriority or (not vdESPState.rescueEXPaused and vdESPState.rescueEXHoldPos ~= nil)) then
                return true
            end
            if vdESPState.autoFleeEnabled and targetObjOrPos and getKiller then
                local tgtPos = (typeof(targetObjOrPos) == "Vector3") and targetObjOrPos or (targetObjOrPos.Parent and targetObjOrPos.Position)
                if tgtPos then
                    local killer = getKiller()
                    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
                    local checkDist = forExitWalk and math.min(tonumber(vdESPState.autoFleeDistance) or 100, 32) or (tonumber(vdESPState.autoFleeDistance) or 100)
                    if kHrp and (kHrp.Position - tgtPos).Magnitude <= checkDist then
                        return true
                    end
                end
            end
        end
        return false
    end

    local function getFixedGeneratorStatus(myChar, forceRefresh)
        if not forceRefresh and (tick() - leverCache.lastFixedCheckTick) < 0.8 and (not vdESPState or not vdESPState.autoLeverEXWantsPriority) then
            return leverCache.cachedFixedStatus, leverCache.cachedTotalGens
        end
        local uniqueGens = {}
        local genList = {}
        local function addGen(obj)
            if not obj or not obj.Parent then return end
            if myChar and obj:IsDescendantOf(myChar) then return end
            if obj:FindFirstAncestor("Lobby") then return end
            local repPt = obj
            local genModel = nil
            if obj:IsA("Model") then
                genModel = obj
                repPt = obj:FindFirstChild("RepairPoint") or obj:FindFirstChild("GeneratorPoint") or obj:FindFirstChildWhichIsA("BasePart")
            elseif obj:IsA("BasePart") then
                genModel = (getGeneratorModel and getGeneratorModel(obj)) or obj.Parent
            end
            if not genModel or uniqueGens[genModel] then return end
            uniqueGens[genModel] = true
            table.insert(genList, { model = genModel, point = repPt })
        end

        pcall(function()
            for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                addGen(pt)
            end
        end)

        local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        if map then
            for _, folderName in ipairs({ "Generators", "new Generators", "generators" }) do
                local f = map:FindFirstChild(folderName)
                if f then
                    for _, child in ipairs(f:GetChildren()) do
                        addGen(child)
                    end
                end
            end
        end

        if #genList == 0 and (tick() - leverCache.lastGenFallbackTick4C) >= 5.0 then
            leverCache.lastGenFallbackTick4C = tick()
            for _, obj in ipairs(workspace:GetDescendants()) do
                if obj:IsA("BasePart") and (obj.Name == "RepairPoint" or obj.Name == "GeneratorPoint") then
                    addGen(obj)
                end
            end
        end

        local fixed = 0
        for _, g in ipairs(genList) do
            local done = false
            if g.point and isGeneratorCompleted then
                local okDone = isGeneratorCompleted(g.point)
                if okDone then done = true end
            end
            if not done and g.model then
                if CollectionService:HasTag(g.model, "Blocked") or CollectionService:HasTag(g.model, "Repaired") or CollectionService:HasTag(g.model, "Completed") then
                    done = true
                elseif tonumber(g.model:GetAttribute("RepairProgress") or g.model:GetAttribute("Progress") or 0) >= 99.5 then
                    done = true
                elseif g.model:GetAttribute("Completed") == true or g.model:GetAttribute("Repaired") == true or g.model:GetAttribute("Fixed") == true then
                    done = true
                end
            end
            if done then fixed = fixed + 1 end
        end

        -- Check power/endgame attributes across workspace and ReplicatedStorage
        local powerAttrs = { "ExitsPowered", "GatesPowered", "ExitPowered", "Endgame", "EscapeActive", "AllGeneratorsDone", "GatesActive" }
        for _, root in ipairs({ workspace, ReplicatedStorage }) do
            for _, attr in ipairs(powerAttrs) do
                if root:GetAttribute(attr) == true then
                    fixed = math.max(fixed, 5)
                end
            end
        end

        local remAttr = workspace:GetAttribute("GeneratorsLeft")
            or workspace:GetAttribute("GensLeft")
            or workspace:GetAttribute("GeneratorsRemaining")
            or workspace:GetAttribute("GensRemaining")
            or ReplicatedStorage:GetAttribute("GeneratorsLeft")
            or ReplicatedStorage:GetAttribute("GensLeft")
            or ReplicatedStorage:GetAttribute("GeneratorsRemaining")
        if remAttr ~= nil and tonumber(remAttr) then
            local rNum = tonumber(remAttr)
            if rNum >= 2 then
                sawMultiGensLeft = true
            elseif rNum == 0 then
                fixed = math.max(fixed, 5)
            elseif rNum == 1 and (sawMultiGensLeft or #genList >= 5 or fixed >= 3) then
                fixed = math.max(fixed, 4)
            end
        end

        if escapetimeTriggeredTick > 0 then
            fixed = math.max(fixed, 5)
        end

        -- Lightweight PlayerGui HUD scan (at most twice per second) for late toggles
        if (tick() - leverCache.lastGuiScanTick) >= 0.5 then
            leverCache.lastGuiScanTick = tick()
            leverCache.cachedGuiFixedGens = 0
            pcall(function()
                local pg = localPlayer and localPlayer:FindFirstChild("PlayerGui")
                if not pg then return end
                for _, gui in ipairs(pg:GetChildren()) do
                    local gLow = gui.Name:lower()
                    if gui:IsA("ScreenGui") and gui.Enabled and not gLow:find("windui") and not gLow:find("skillcheck") and not gLow:find("riel") then
                        for _, desc in ipairs(gui:GetDescendants()) do
                            if desc:IsA("TextLabel") and desc.Visible and type(desc.Text) == "string" and #desc.Text > 0 and #desc.Text <= 80 then
                                local txt = desc.Text:lower()
                                if txt:find("power") and (txt:find("exit") or txt:find("gate")) then
                                    leverCache.cachedGuiFixedGens = 5
                                    break
                                elseif txt:find("exit gates") and (txt:find("open") or txt:find("escape") or txt:find("powered")) then
                                    leverCache.cachedGuiFixedGens = 5
                                    break
                                elseif txt:find("0 generator") or txt:find("0 gen") then
                                    leverCache.cachedGuiFixedGens = 5
                                    break
                                elseif txt:find("1 generator") or txt:find("1 gen") then
                                    if #genList >= 5 or sawMultiGensLeft then
                                        leverCache.cachedGuiFixedGens = math.max(leverCache.cachedGuiFixedGens, 4)
                                    end
                                end
                            end
                        end
                    end
                    if leverCache.cachedGuiFixedGens >= 5 then break end
                end
            end)
        end
        if leverCache.cachedGuiFixedGens > fixed then
            fixed = leverCache.cachedGuiFixedGens
        end

        leverCache.cachedFixedStatus = fixed
        leverCache.cachedTotalGens = #genList
        leverCache.lastFixedCheckTick = tick()
        return fixed, #genList
    end

    local function readLeverProgress(gate)
        local objs = { gate.model, gate.point and gate.point.Parent, gate.point }
        local attrs = { "LeverProgress", "ExitProgress", "GateProgress", "OpenProgress", "Progress" }
        local bestProg = 0
        local scanned = {}
        local function checkObj(obj)
            if not obj or not obj.Parent or scanned[obj] then return end
            scanned[obj] = true
            for _, attr in ipairs(attrs) do
                local v = obj:GetAttribute(attr)
                if v ~= nil and tonumber(v) then
                    local num = tonumber(v)
                    if num > bestProg then bestProg = num end
                end
                local childVal = obj:FindFirstChild(attr)
                if childVal and (childVal:IsA("NumberValue") or childVal:IsA("IntValue")) then
                    if childVal.Value > bestProg then bestProg = childVal.Value end
                end
            end
        end
        for _, obj in ipairs(objs) do checkObj(obj) end
        if gate.model then
            for _, desc in ipairs(gate.model:GetDescendants()) do
                if desc:IsA("NumberValue") or desc:IsA("IntValue") then
                    local low = desc.Name:lower()
                    if low:find("progress") or low:find("lever") or low:find("open") then
                        local num = tonumber(desc.Value)
                        if num and num > bestProg then bestProg = num end
                    end
                elseif desc:IsA("Model") or desc:IsA("BasePart") then
                    checkObj(desc)
                end
            end
        end
        return bestProg
    end

    local function isGateDoorOpen(gate)
        if not gate then return false end
        local partLists = { gate.doorParts or {}, gate.trackedParts or {} }
        for _, plist in ipairs(partLists) do
            for _, dp in ipairs(plist) do
                if dp and dp.Parent then
                    local p0 = initialPartPos[dp]
                    if p0 and (dp.Position - p0).Magnitude >= 2.2 then
                        return true
                    end
                    local y0 = initialDoorY[dp]
                    if y0 and (dp.Position.Y - y0) >= 3.0 then
                        return true
                    end
                    local c0 = initialPartCollide[dp]
                    if c0 == true and dp.CanCollide == false then
                        return true
                    end
                    if dp.Size.Magnitude >= 6 and dp.CanCollide == false and dp.Transparency >= 0.85 and (escapetimeTriggeredTick > 0 or readLeverProgress(gate) >= 90) then
                        return true
                    end
                elseif initialPartPos[dp] ~= nil then
                    return true
                end
            end
        end
        return false
    end

    local function getGateDirectionInfo(gate, myChar)
        local genCenter = Vector3.zero
        local genCount = 0
        local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        if map then
            for _, folderName in ipairs({ "Generators", "new Generators", "generators" }) do
                local f = map:FindFirstChild(folderName)
                if f then
                    for _, ch in ipairs(f:GetChildren()) do
                        local p = ch:IsA("BasePart") and ch or (ch:IsA("Model") and (ch.PrimaryPart or ch:FindFirstChildWhichIsA("BasePart")))
                        if p then
                            genCenter = genCenter + p.Position
                            genCount = genCount + 1
                        end
                    end
                end
            end
        end
        if genCount > 0 then
            genCenter = genCenter / genCount
        end

        local doorCenter = (gate.model and initialDoorCenter[gate.model]) or nil
        local doorPartRef = nil
        if gate.doorParts and #gate.doorParts > 0 then
            local sum = Vector3.zero
            local cnt = 0
            local anyMoved = false
            for _, dp in ipairs(gate.doorParts) do
                if dp and dp.Parent then
                    if not doorPartRef then doorPartRef = dp end
                    local p0 = initialPartPos[dp]
                    if p0 and (dp.Position - p0).Magnitude >= 2.2 then
                        anyMoved = true
                    end
                    sum = sum + (p0 or dp.Position)
                    cnt = cnt + 1
                end
            end
            if not doorCenter and cnt > 0 then
                doorCenter = sum / cnt
                if not anyMoved and gate.model then
                    initialDoorCenter[gate.model] = doorCenter
                end
            end
        end
        if not doorCenter and gate.model and gate.model:IsA("Model") then
            local okBB, bbCF = pcall(function() return gate.model:GetBoundingBox() end)
            if okBB and bbCF then doorCenter = bbCF.Position end
        end
        doorCenter = doorCenter or gate.point.Position

        local mapToGate = Vector3.new(doorCenter.X - genCenter.X, 0, doorCenter.Z - genCenter.Z)
        local outDir = (mapToGate.Magnitude >= 0.5) and mapToGate.Unit or Vector3.new(1, 0, 0)
        if doorPartRef and doorPartRef.Parent then
            local sz = doorPartRef.Size
            local candAxis = (sz.Z <= sz.X) and doorPartRef.CFrame.LookVector or doorPartRef.CFrame.RightVector
            local flatAxis = Vector3.new(candAxis.X, 0, candAxis.Z)
            if flatAxis.Magnitude >= 0.2 then
                flatAxis = flatAxis.Unit
                if flatAxis:Dot(outDir) < 0 then flatAxis = -flatAxis end
                outDir = flatAxis
            end
        end

        local doorwayFloorY = (vdESPState and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(doorCenter.X, doorCenter.Y + 4.0, doorCenter.Z, gate.model) or nil
        if not doorwayFloorY then
            doorwayFloorY = (vdESPState and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(gate.point.Position.X, gate.point.Position.Y + 2.0, gate.point.Z, gate.model) or (doorCenter.Y - 3.0)
        end

        return {
            genCenter = genCenter,
            doorCenter = doorCenter,
            doorPartRef = doorPartRef,
            outDir = outDir,
            doorwayFloorY = doorwayFloorY,
            map = map
        }
    end

    local function probeGateCorridorOpen(gate, myChar, preInfo)
        local info = preInfo or getGateDirectionInfo(gate, myChar)
        local dc = info.doorCenter
        local outDir = info.outDir
        local perpDir = Vector3.new(-outDir.Z, 0, outDir.X)
        local probeY = (info.doorwayFloorY or (dc.Y - 3.0)) + 3.4

        local rp = RaycastParams.new()
        rp.FilterType = Enum.RaycastFilterType.Exclude
        rp.RespectCanCollide = true
        rp.IgnoreWater = true
        local excl = {}
        if myChar then table.insert(excl, myChar) end
        for _, plr in ipairs(Players:GetPlayers()) do
            if plr.Character then table.insert(excl, plr.Character) end
        end
        local lobby = workspace:FindFirstChild("Lobby")
        if lobby then table.insert(excl, lobby) end
        rp.FilterDescendantsInstances = excl

        local clearLanes = 0
        local blockedLanes = 0
        local bestOffset = 0
        local bestAbsOffset = math.huge
        for _, off in ipairs({ 0, -2.0, 2.0, -4.0, 4.0 }) do
            local orig = Vector3.new(dc.X - outDir.X * 9.0 + perpDir.X * off, probeY, dc.Z - outDir.Z * 9.0 + perpDir.Z * off)
            local hit = workspace:Raycast(orig, outDir * 23.0, rp)
            if not hit or hit.Distance >= 18.0 then
                clearLanes = clearLanes + 1
                if math.abs(off) < bestAbsOffset then
                    bestAbsOffset = math.abs(off)
                    bestOffset = off
                end
            elseif hit.Distance <= 14.5 then
                blockedLanes = blockedLanes + 1
            end
        end

        local clearDoorCenter = Vector3.new(dc.X + perpDir.X * bestOffset, dc.Y, dc.Z + perpDir.Z * bestOffset)
        return (clearLanes >= 2), clearLanes, blockedLanes, clearDoorCenter, info
    end

    local function hasGreenGateIndicator(gate)
        if not gate or not gate.model then return false end
        for _, desc in ipairs(gate.model:GetDescendants()) do
            if desc:IsA("Light") and desc.Enabled then
                if desc.Color.G > (desc.Color.R + 0.18) and desc.Color.G > (desc.Color.B + 0.12) then
                    return true
                end
            elseif desc:IsA("BasePart") and desc.Material == Enum.Material.Neon and desc.Transparency < 0.8 then
                if desc.Color.G > (desc.Color.R + 0.18) and desc.Color.G > (desc.Color.B + 0.12) then
                    return true
                end
            end
        end
        return false
    end

    local function isGateCompleted(gate)
        if not gate or not gate.point or not gate.point.Parent then return false, 0 end
        if sessionCompletedLevers[gate.point] or (gate.model and sessionCompletedLevers[gate.model]) then
            return true, 100
        end
        local prog = readLeverProgress(gate)
        if prog >= 99.5 then return true, 100 end
        if isGateDoorOpen(gate) then return true, 100 end

        local boolAttrs = { "Opened", "Open", "IsOpen", "Completed", "Activated", "Done", "Unlocked", "GateOpen", "SwitchDone" }
        local toCheck = { gate.model, gate.point.Parent, gate.point }
        if gate.model then
            for _, d in ipairs(gate.model:GetDescendants()) do
                if d:IsA("Model") or d:IsA("BasePart") or d:IsA("BoolValue") then
                    table.insert(toCheck, d)
                end
            end
        end
        for _, obj in ipairs(toCheck) do
            if obj and obj.Parent then
                if obj:IsA("BoolValue") then
                    local low = obj.Name:lower()
                    if obj.Value == true and (low == "open" or low == "opened" or low == "isopen" or low == "completed" or low == "done" or low == "gateopen" or low == "unlocked") then
                        return true, 100
                    end
                else
                    if CollectionService:HasTag(obj, "Opened") or CollectionService:HasTag(obj, "Open") or CollectionService:HasTag(obj, "Completed") then
                        return true, 100
                    end
                    for _, attr in ipairs(boolAttrs) do
                        if obj:GetAttribute(attr) == true then return true, 100 end
                        local bv = obj:FindFirstChild(attr)
                        if bv and bv:IsA("BoolValue") and bv.Value == true then return true, 100 end
                    end
                end
            end
        end
        return false, prog
    end

    local function isGateAccessible(gate)
        local done, prog = isGateCompleted(gate)
        if done then return false end
        if prog > 0.1 then return true end

        -- Check live active ProximityPrompts FIRST (even if parent attribute lags behind)
        for _, p in ipairs(gate.prompts) do
            if p and p.Parent and p.Enabled == true then
                return true
            end
        end

        local objs = { gate.model, gate.point and gate.point.Parent, gate.point, workspace, ReplicatedStorage }
        local posAttrs = { "Powered", "IsPowered", "CanExit", "CanPull", "CanInteract", "LeverActive", "ExitActive", "ExitsPowered", "GatesPowered", "ExitPowered", "Ready", "Accessible", "Available", "Unlocked" }
        for _, obj in ipairs(objs) do
            if obj then
                for _, attr in ipairs(posAttrs) do
                    if obj:GetAttribute(attr) == true then return true end
                end
            end
        end

        local explicitlyLocked = (gate.model and (gate.model:GetAttribute("Locked") == true or gate.model:GetAttribute("Powered") == false or CollectionService:HasTag(gate.model, "Locked")))
            or (gate.point and (gate.point:GetAttribute("Locked") == true or CollectionService:HasTag(gate.point, "Locked")))
        if explicitlyLocked then return false end

        return false
    end

    local function isExcludedObject(obj, myChar)
        if not obj or not obj.Parent then return true end
        if myChar and obj:IsDescendantOf(myChar) then return true end
        if obj:FindFirstAncestor("Lobby") then return true end
        for _, plr in ipairs(Players:GetPlayers()) do
            if plr.Character and obj:IsDescendantOf(plr.Character) then return true end
        end
        local curr = obj
        while curr and curr ~= workspace do
            local low = curr.Name:lower()
            if low:find("gen") or low:find("repair") or low:find("hook") or low:find("pallet") or low:find("locker") or low:find("chest") or low:find("window") or low:find("vault") or low:find("trap") then
                return true
            end
            curr = curr.Parent
        end
        return false
    end

    local function isExitContainerFolder(inst)
        if not inst or not inst:IsA("Folder") then return false end
        local low = inst.Name:lower()
        return low == "exits" or low == "exitgates" or low == "gates" or low == "levers" or low == "exit" or low == "doors"
    end

    local function collectExitLevers(myChar, forceRefresh)
        if not forceRefresh and #leverCache.cachedExitGates > 0 and (tick() - leverCache.lastGateCacheTick) < 1.5 then
            local allValid = true
            for _, g in ipairs(leverCache.cachedExitGates) do
                if not g.point or not g.point.Parent then
                    allValid = false
                    break
                end
            end
            if allValid then
                return leverCache.cachedExitGates
            end
        end
        local byModel = {}
        local ordered = {}

        local function registerGate(candidate)
            if isExcludedObject(candidate, myChar) then return end
            if isExitContainerFolder(candidate) then
                for _, ch in ipairs(candidate:GetChildren()) do
                    registerGate(ch)
                end
                return
            end

            local gateModel = nil
            if candidate:IsA("Model") or candidate:IsA("Folder") then
                gateModel = candidate
            else
                local curr = candidate.Parent
                while curr and curr ~= workspace do
                    if isExitContainerFolder(curr) then
                        break
                    end
                    local low = curr.Name:lower()
                    if (curr:IsA("Model") or curr:IsA("Folder")) and (low:find("exit") or low:find("gate") or low:find("lever") or (curr.Parent and isExitContainerFolder(curr.Parent))) then
                        gateModel = curr
                        if curr.Parent and isExitContainerFolder(curr.Parent) then
                            break
                        end
                    end
                    curr = curr.Parent
                end
                gateModel = gateModel or candidate:FindFirstAncestorOfClass("Model") or candidate.Parent or candidate
            end
            if not gateModel or byModel[gateModel] then return end

            local prompts = {}
            local promptSet = {}
            local promptHosts = {}
            local doorParts = {}
            local trackedParts = {}
            local escapeZones = {}
            local scoredParts = {}
            local searchScope = gateModel:GetDescendants()
            if candidate:IsA("BasePart") then table.insert(searchScope, candidate) end

            local function addPrompt(p)
                if p and p:IsA("ProximityPrompt") and not promptSet[p] then
                    promptSet[p] = true
                    table.insert(prompts, p)
                    if p.Enabled == true then
                        gateWasEnabledPrompt[gateModel] = true
                    end
                    local host = p:FindFirstAncestorWhichIsA("BasePart")
                    if host then promptHosts[host] = true end
                end
            end

            for _, desc in ipairs(searchScope) do
                if desc:IsA("ProximityPrompt") then
                    addPrompt(desc)
                end
            end

            for _, desc in ipairs(searchScope) do
                if desc:IsA("BasePart") then
                    local low = desc.Name:lower()
                    if desc.Size.Magnitude >= 4.5 and not low:find("floor") and not low:find("ground") and not low:find("base") then
                        table.insert(trackedParts, desc)
                        if initialPartPos[desc] == nil then
                            initialPartPos[desc] = desc.Position
                            initialPartCollide[desc] = desc.CanCollide
                        end
                    end
                    if (low:find("escape") or low:find("exitarea") or low:find("exitzone") or low:find("exittrigger") or low:find("finish") or low:find("leave") or (low:find("trigger") and not promptHosts[desc] and not low:find("lever"))) and not isExcludedObject(desc, myChar) then
                        table.insert(escapeZones, desc)
                    elseif (low:find("door") or low:find("shutter") or low:find("bars") or low:find("slab") or (low:find("gate") and not promptHosts[desc] and not low:find("lever") and not low:find("switch") and not low:find("frame") and not low:find("post"))) and desc.Size.Magnitude >= 4 then
                        table.insert(doorParts, desc)
                        if initialDoorY[desc] == nil then
                            initialDoorY[desc] = desc.Position.Y
                            initialDoorCanCollide[desc] = desc.CanCollide
                        end
                    end

                    local sc = 0
                    if promptHosts[desc] then sc = sc + 160 end
                    if desc == candidate then sc = sc + 12 end
                    if low == "leverpoint" or low == "exitpoint" or low == "exitlever" or low == "gatelever" or low == "switchpoint" or low == "pullpoint" then sc = sc + 100 end
                    if low == "lever" or low == "switch" or low == "interact" then sc = sc + 65 end
                    if low:find("lever") or low:find("switch") or low:find("handle") or low:find("pull") or low:find("button") then sc = sc + 30 end
                    if not promptHosts[desc] and (low:find("door") or low:find("wall") or low:find("frame") or low:find("pillar") or low:find("escape") or low:find("zone") or low:find("trigger")) then sc = sc - 30 end
                    table.insert(scoredParts, { part = desc, score = sc })
                end
            end

            table.sort(scoredParts, function(a, b) return a.score > b.score end)
            local bestPart = scoredParts[1] and scoredParts[1].part or nil
            local leverParts = {}
            local seenLP = {}
            for _, item in ipairs(scoredParts) do
                if (item.score >= 25 or #leverParts == 0) and not seenLP[item.part] then
                    seenLP[item.part] = true
                    table.insert(leverParts, item.part)
                    if #leverParts >= 4 then break end
                end
            end

            if not bestPart and candidate:IsA("BasePart") then
                bestPart = candidate
                table.insert(leverParts, candidate)
            elseif not bestPart and gateModel:IsA("Model") then
                bestPart = gateModel.PrimaryPart or gateModel:FindFirstChildWhichIsA("BasePart")
                if bestPart then table.insert(leverParts, bestPart) end
            end

            if bestPart and bestPart:IsA("BasePart") then
                -- Also check nearby orphan ProximityPrompts within 16 studs (e.g. prompt hosted in adjacent folder)
                local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
                if #prompts == 0 and map then
                    for _, desc in ipairs(map:GetDescendants()) do
                        if desc:IsA("ProximityPrompt") and not isExcludedObject(desc, myChar) then
                            local host = desc:FindFirstAncestorWhichIsA("BasePart")
                            if host and (host.Position - bestPart.Position).Magnitude <= 16 then
                                addPrompt(desc)
                            end
                        end
                    end
                end
                local entry = {
                    model = gateModel,
                    point = bestPart,
                    leverParts = leverParts,
                    prompts = prompts,
                    doorParts = doorParts,
                    trackedParts = trackedParts,
                    escapeZones = escapeZones
                }
                byModel[gateModel] = entry
                table.insert(ordered, entry)
            end
        end

        for _, tagName in ipairs({ "ExitLever", "LeverPoint", "ExitPoint", "GateLever", "ExitGate", "ExitSwitch", "Lever", "Exit", "EscapeZone", "ExitArea" }) do
            pcall(function()
                for _, obj in ipairs(CollectionService:GetTagged(tagName)) do
                    registerGate(obj)
                end
            end)
        end

        local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        if map then
            for _, folderName in ipairs({ "Exits", "ExitGates", "Gates", "Levers", "Exit" }) do
                local f = map:FindFirstChild(folderName)
                if f then
                    for _, child in ipairs(f:GetChildren()) do
                        registerGate(child)
                    end
                end
            end
            for _, child in ipairs(map:GetChildren()) do
                local low = child.Name:lower()
                if low:find("exitgate") or low:find("exitlever") or low:match("^gate[%s_%-]*%d*$") or low:match("^exit[%s_%-]*%d*$") then
                    registerGate(child)
                end
            end
        end

        if #ordered == 0 and (tick() - leverCache.lastGateFallbackTick) >= 5.0 then
            leverCache.lastGateFallbackTick = tick()
            for _, desc in ipairs(workspace:GetDescendants()) do
                if desc:IsA("ProximityPrompt") then
                    local txt = ((desc.ObjectText or "") .. " " .. (desc.ActionText or "") .. " " .. (desc.Parent and desc.Parent.Name or "")):lower()
                    if txt:find("lever") or txt:find("exit") or txt:find("gate") or txt:find("switch") or txt:find("power") then
                        registerGate(desc:FindFirstAncestorWhichIsA("BasePart") or desc.Parent)
                    end
                elseif desc:IsA("BasePart") or desc:IsA("Model") then
                    local low = desc.Name:lower()
                    if low == "exitlever" or low == "leverpoint" or low == "exitpoint" or low == "gatelever" or low == "exitgate" or low == "exitswitch" then
                        registerGate(desc)
                    end
                end
            end
        end

        leverCache.cachedExitGates = ordered
        leverCache.lastGateCacheTick = tick()
        return ordered
    end

    local function findSafeSurfaceLeverPos(leverPt, gateModel)
        local floorY = autoLeverFloorY
        if not floorY and vdESPState and vdESPState.findFloorYBelow then
            floorY = vdESPState.findFloorYBelow(leverPt.Position.X, leverPt.Position.Y, leverPt.Position.Z, gateModel)
            autoLeverFloorY = floorY
        end
        local baseY = floorY and (floorY + 3.0) or leverPt.Position.Y

        local genCenter = Vector3.zero
        local genCount = 0
        local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
        if map then
            for _, folderName in ipairs({ "Generators", "new Generators", "generators" }) do
                local f = map:FindFirstChild(folderName)
                if f then
                    for _, ch in ipairs(f:GetChildren()) do
                        local p = ch:IsA("BasePart") and ch or (ch:IsA("Model") and (ch.PrimaryPart or ch:FindFirstChildWhichIsA("BasePart")))
                        if p then
                            genCenter = genCenter + p.Position
                            genCount = genCount + 1
                        end
                    end
                end
            end
        end

        local rp = RaycastParams.new()
        rp.FilterType = Enum.RaycastFilterType.Exclude
        rp.RespectCanCollide = true
        rp.IgnoreWater = true
        local excl = {}
        if localPlayer and localPlayer.Character then table.insert(excl, localPlayer.Character) end
        rp.FilterDescendantsInstances = excl

        local dirs = {}
        if genCount > 0 then
            local gDir = Vector3.new((genCenter / genCount).X - leverPt.Position.X, 0, (genCenter / genCount).Z - leverPt.Position.Z)
            if gDir.Magnitude >= 0.1 then table.insert(dirs, gDir.Unit) end
        end
        local lv = Vector3.new(leverPt.CFrame.LookVector.X, 0, leverPt.CFrame.LookVector.Z)
        local rv = Vector3.new(leverPt.CFrame.RightVector.X, 0, leverPt.CFrame.RightVector.Z)
        if lv.Magnitude >= 0.1 then
            table.insert(dirs, lv.Unit)
            table.insert(dirs, -lv.Unit)
        end
        if rv.Magnitude >= 0.1 then
            table.insert(dirs, rv.Unit)
            table.insert(dirs, -rv.Unit)
        end
        for deg = 0, 315, 45 do
            local r = math.rad(deg)
            table.insert(dirs, Vector3.new(math.cos(r), 0, math.sin(r)))
        end

        local bestPos = nil
        local bestScore = -math.huge
        for _, d in ipairs(dirs) do
            for _, rad in ipairs({ 2.8, 3.6 }) do
                local cx = leverPt.Position.X + d.X * rad
                local cz = leverPt.Position.Z + d.Z * rad
                local fy = (vdESPState and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(cx, leverPt.Position.Y + 4.0, cz, gateModel) or floorY
                if fy and math.abs(fy - (floorY or fy)) <= 4.0 then
                    local standPos = Vector3.new(cx, fy + 3.0, cz)
                    local rayToLever = leverPt.Position - standPos
                    local hit = workspace:Raycast(standPos, rayToLever, rp)
                    local blockedWall = hit and hit.Instance and (not gateModel or not hit.Instance:IsDescendantOf(gateModel))
                    local insideWall = workspace:Raycast(standPos + Vector3.new(0, 1.5, 0), Vector3.new(0, -1.2, 0), rp)
                    local sc = (blockedWall and -100 or 50) + (insideWall and -80 or 20) - rad * 4
                    if hit and gateModel and hit.Instance:IsDescendantOf(gateModel) and hit.Instance ~= leverPt and (hit.Position - standPos).Magnitude < 1.2 then
                        sc = sc - 120
                    end
                    if sc > bestScore then
                        bestScore = sc
                        bestPos = standPos
                    end
                end
            end
        end

        return bestPos or Vector3.new(leverPt.Position.X, baseY, leverPt.Position.Z + 2.8)
    end

    local function computeLeverTargetPos(leverPt, gateModel, useSurface)
        local floorY = autoLeverFloorY
        if not floorY and vdESPState and vdESPState.findFloorYBelow then
            floorY = vdESPState.findFloorYBelow(leverPt.Position.X, leverPt.Position.Y, leverPt.Position.Z, gateModel)
            autoLeverFloorY = floorY
        end

        if useSurface then
            return findSafeSurfaceLeverPos(leverPt, gateModel)
        end

        local desiredDepth = 3.5
        local destY
        if floorY and floorY <= (leverPt.Position.Y - 0.3) and floorY >= (leverPt.Position.Y - 6.5) then
            destY = floorY - desiredDepth
        else
            destY = leverPt.Position.Y - 6.8
        end
        -- Strictly preserve server interaction vertical radius (<= 7.8 studs below LeverPoint)
        local minReachY = leverPt.Position.Y - 7.8
        if destY < minReachY then
            destY = minReachY
        end
        return Vector3.new(leverPt.Position.X, destY, leverPt.Position.Z)
    end

    local function enforcePos(tolerance)
        local myChar = localPlayer.Character
        if not myChar or not myChar:IsDescendantOf(workspace) then return false end
        local myHrp = myChar:FindFirstChild("HumanoidRootPart")
        if not myHrp or not autoLeverHoldPos or autoLeverTransiting then return false end
        if isYieldedByOtherFeatures(myChar, autoLeverPoint) then return false end
        if (autoLeverRetryStep % 3) >= 1 then return false end

        local hum = myChar:FindFirstChildOfClass("Humanoid")
        if hum then
            hum.PlatformStand = false
            if hum.Sit then hum.Sit = false end
        end

        setLeverCollisionState(myChar, false)
        if vdESPState and vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, true)
        end

        local curPos = myHrp.Position
        if (curPos - autoLeverHoldPos).Magnitude > (tolerance or 0.25) then
            myHrp.CFrame = CFrame.new(autoLeverHoldPos)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            return false
        end
        myHrp.AssemblyLinearVelocity = Vector3.zero
        myHrp.AssemblyAngularVelocity = Vector3.zero
        return true
    end

    local function getActionKeyCode()
        local raw = localPlayer and localPlayer:GetAttribute("kb_action")
        if type(raw) == "string" then
            local okEnum, kc = pcall(function() return Enum.KeyCode[raw] end)
            if okEnum and kc then return kc end
        end
        return Enum.KeyCode.E
    end

    local function endLeverPrompts(gate)
        if gate and gate.prompts then
            for _, p in ipairs(gate.prompts) do
                if p and p.Parent then
                    pcall(function() p:InputHoldEnd() end)
                    local orig = savedPromptState[p]
                    if orig then
                        pcall(function()
                            p.HoldDuration = orig.hold
                            p.MaxActivationDistance = orig.dist
                            p.RequiresLineOfSight = orig.los
                        end)
                        savedPromptState[p] = nil
                    end
                end
            end
        end
        pcall(function()
            local vim = game:GetService("VirtualInputManager")
            vim:SendKeyEvent(false, Enum.KeyCode.E, false, game)
            local kc = getActionKeyCode()
            if kc ~= Enum.KeyCode.E then
                vim:SendKeyEvent(false, kc, false, game)
            end
        end)
    end

    local function stopAutoLeverEX()
        autoLeverHoldPos = nil
        autoLeverPoint = nil
        autoLeverModel = nil
        autoLeverFloorY = nil
        autoLeverTransiting = false
        engineRunning = false
        clearMarker()
        for p, orig in pairs(savedPromptState) do
            if p and p.Parent and orig then
                pcall(function()
                    p:InputHoldEnd()
                    p.HoldDuration = orig.hold
                    p.MaxActivationDistance = orig.dist
                    p.RequiresLineOfSight = orig.los
                end)
            end
            savedPromptState[p] = nil
        end
        if vdESPState then
            vdESPState.autoLeverEXHoldPos = nil
            vdESPState.autoLeverEXPaused = false
            vdESPState.autoLeverEXWantsPriority = false
        end
        if autoLeverSteppedConn then pcall(function() autoLeverSteppedConn:Disconnect() end) autoLeverSteppedConn = nil end
        if autoLeverHeartbeatConn then pcall(function() autoLeverHeartbeatConn:Disconnect() end) autoLeverHeartbeatConn = nil end
        if autoLeverAnimConn then pcall(function() autoLeverAnimConn:Disconnect() end) autoLeverAnimConn = nil end
        if autoEscapeTimeConn then pcall(function() autoEscapeTimeConn:Disconnect() end) autoEscapeTimeConn = nil end

        local myChar = localPlayer and localPlayer.Character
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        local yielding = vdESPState and (
            (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
            or (vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking)
            or (vdESPState.rescueEXEnabled and vdESPState.rescueEXWantsPriority)
        )
        unlockMotion(myChar, myHrp, not yielding and ghostAutoReturn, not yielding)
        autoLeverOrigCFrame = nil
    end

    local function triggerLeverPrompts(gate, instantHold, sendKeys)
        if gate and gate.prompts then
            for _, p in ipairs(gate.prompts) do
                if p and p.Parent then
                    if not savedPromptState[p] then
                        savedPromptState[p] = {
                            hold = p.HoldDuration,
                            dist = p.MaxActivationDistance,
                            los = p.RequiresLineOfSight
                        }
                    end
                    pcall(function()
                        p.Enabled = true
                        p.RequiresLineOfSight = false
                        if (p.MaxActivationDistance or 0) < 30 then p.MaxActivationDistance = 30 end
                        if instantHold then
                            p.HoldDuration = 0
                        else
                            p.HoldDuration = savedPromptState[p].hold
                        end
                    end)
                    pcall(function() p:InputHoldBegin() end)
                    if instantHold and typeof(fireproximityprompt) == "function" then
                        pcall(fireproximityprompt, p)
                    end
                end
            end
        end
        if sendKeys then
            pcall(function()
                local cas = game:GetService("ContextActionService")
                local fakeInput = { UserInputType = Enum.UserInputType.Keyboard, UserInputState = Enum.UserInputState.Begin }
                pcall(function() cas:CallFunction("action", Enum.UserInputState.Begin, fakeInput) end)
            end)
            pcall(function()
                local vim = game:GetService("VirtualInputManager")
                vim:SendKeyEvent(true, Enum.KeyCode.E, false, game)
                local kc = getActionKeyCode()
                if kc ~= Enum.KeyCode.E then
                    vim:SendKeyEvent(true, kc, false, game)
                end
            end)
        end
    end

    local function preClearConflictingAction(myChar, myHrp)
        local wasDoingAction = myChar:GetAttribute("isRepairing") == true or myChar:GetAttribute("isHealing") == true or (ghostEXHoldPos ~= nil)
        pcall(function()
            if myChar:GetAttribute("isRepairing") == true then
                local rmt = getVDRemotes and getVDRemotes()
                if rmt and rmt.Generator and rmt.Generator:FindFirstChild("RepairEvent") and lastCapturedGenPoint then
                    rmt.Generator.RepairEvent:FireServer(lastCapturedGenPoint, false, nil, lastCapturedRepairRequestId, myChar)
                end
                myChar:SetAttribute("isRepairing", false)
            end
            if myChar:GetAttribute("isHealing") == true then
                myChar:SetAttribute("isHealing", false)
            end
            if CollectionService then
                if myHrp then CollectionService:RemoveTag(myHrp, "doing action") end
                CollectionService:RemoveTag(myChar, "doing action")
            end
        end)
        if wasDoingAction then
            task.wait(0.06)
        end
    end

    local function computeExitCorridorData(gate, myChar)
        local isOpenRay, _, _, clearDoorCenter, info = probeGateCorridorOpen(gate, myChar)
        local genCenter = info.genCenter
        local outDir = info.outDir
        local doorCenter = isOpenRay and clearDoorCenter or info.doorCenter
        local map = info.map

        -- Find nearest explicit escape trigger BasePart inside gate OR within 48 studs of doorway
        local escapePart = nil
        local bestEscDist = math.huge
        if gate.escapeZones then
            for _, ep in ipairs(gate.escapeZones) do
                if ep and ep.Parent then
                    local d = (ep.Position - doorCenter).Magnitude
                    if d < bestEscDist then
                        bestEscDist = d
                        escapePart = ep
                    end
                end
            end
        end
        if not escapePart then
            local searchRoot = map or workspace
            for _, desc in ipairs(searchRoot:GetDescendants()) do
                if desc:IsA("BasePart") and not isExcludedObject(desc, myChar) then
                    local low = desc.Name:lower()
                    if low:find("escape") or low:find("exitarea") or low:find("exitzone") or low:find("exittrigger") or low:find("finish") or low:find("leave") then
                        local d = (desc.Position - doorCenter).Magnitude
                        if d <= 52 and d < bestEscDist then
                            bestEscDist = d
                            escapePart = desc
                        end
                    end
                end
            end
        end

        local doorwayFloorY = info.doorwayFloorY
        local innerX = doorCenter.X - outDir.X * 6.5
        local innerZ = doorCenter.Z - outDir.Z * 6.5
        local innerFloorY = (vdESPState and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(innerX, doorCenter.Y + 5.0, innerZ, gate.model) or doorwayFloorY

        local entrySurfacePos = Vector3.new(innerX, (innerFloorY or doorwayFloorY) + 3.1, innerZ)
        local waypoints = {}
        table.insert(waypoints, Vector3.new(doorCenter.X, doorwayFloorY + 3.1, doorCenter.Z))

        if escapePart and escapePart.Parent then
            local epPos = escapePart.Position
            local epFloorY = (vdESPState and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(epPos.X, epPos.Y + 4.0, epPos.Z, nil) or doorwayFloorY
            table.insert(waypoints, Vector3.new(epPos.X, (epFloorY or epPos.Y) + 3.1, epPos.Z))
            table.insert(waypoints, Vector3.new(epPos.X + outDir.X * 10, (epFloorY or epPos.Y) + 3.1, epPos.Z + outDir.Z * 10))
        else
            for _, distStep in ipairs({ 14, 26, 38, 48 }) do
                local wx = doorCenter.X + outDir.X * distStep
                local wz = doorCenter.Z + outDir.Z * distStep
                local wy = (vdESPState and vdESPState.findFloorYBelow) and vdESPState.findFloorYBelow(wx, doorwayFloorY + 6.0, wz, nil) or nil
                if wy then
                    table.insert(waypoints, Vector3.new(wx, wy + 3.1, wz))
                else
                    break
                end
            end
        end

        return {
            genCenter = genCenter,
            doorCenter = doorCenter,
            outDir = outDir,
            entrySurfacePos = entrySurfacePos,
            entryFloorY = innerFloorY or doorwayFloorY,
            escapePart = escapePart,
            waypoints = waypoints
        }
    end

    local function startAutoLeverEX()
        if engineRunning and vdESPState and vdESPState.autoLeverEXSession and vdESPState.autoLeverEXSession > 0 then
            return
        end
        stopAutoLeverEX()
        if not vdESPState then return end
        engineRunning = true
        vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1
        local thisSession = vdESPState.autoLeverEXSession

        local function isStillRunning()
            return isAnyLeverExitEnabled() and vdESPState.autoLeverEXSession == thisSession
        end

        local function clearHoldConns()
            if autoLeverSteppedConn then pcall(function() autoLeverSteppedConn:Disconnect() end) autoLeverSteppedConn = nil end
            if autoLeverHeartbeatConn then pcall(function() autoLeverHeartbeatConn:Disconnect() end) autoLeverHeartbeatConn = nil end
        end

        local function ensureHoldConns()
            if not autoLeverSteppedConn then
                autoLeverSteppedConn = RunService.Stepped:Connect(function()
                    if not isStillRunning() or not autoLeverHoldPos then
                        clearHoldConns()
                        return
                    end
                    pcall(function() enforcePos(0.25) end)
                end)
            end
            if not autoLeverHeartbeatConn then
                autoLeverHeartbeatConn = RunService.Heartbeat:Connect(function()
                    if not isStillRunning() or not autoLeverHoldPos then
                        clearHoldConns()
                        return
                    end
                    pcall(function() enforcePos(0.25) end)
                end)
            end
        end

        local remotes = getVDRemotes and getVDRemotes()
        if remotes and remotes.Exit and remotes.Exit:FindFirstChild("LeverAnim") then
            pcall(function()
                autoLeverAnimConn = remotes.Exit.LeverAnim.OnClientEvent:Connect(function(animChar, isPulling)
                    if not isStillRunning() then return end
                    if animChar == localPlayer.Character and isPulling == true then
                        lastServerLeverConfirm = tick()
                    end
                end)
            end)
        end
        if remotes and remotes.Game and remotes.Game:FindFirstChild("Escapetime") then
            pcall(function()
                autoEscapeTimeConn = remotes.Game.Escapetime.OnClientEvent:Connect(function()
                    if not isStillRunning() then return end
                    escapetimeTriggeredTick = tick()
                end)
            end)
        end

        -- Main Auto Lever EX & Auto Exit EX Coordinator Thread
        task.spawn(function()
            local trackedChar = nil
            local failCount = 0
            local lastFixedSeen = -1

            while isStillRunning() do
                local ok = pcall(function()
                    local myChar = localPlayer.Character
                    if not myChar or not myChar:IsDescendantOf(workspace) or hasLocalEscaped(myChar) then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        autoLeverPoint = nil
                        autoLeverModel = nil
                        autoLeverFloorY = nil
                        clearMarker()
                        task.wait(0.75)
                        return
                    end

                    if trackedChar ~= myChar then
                        trackedChar = myChar
                        sessionCompletedLevers = {}
                        initialDoorY = {}
                        initialDoorCanCollide = {}
                        initialPartPos = {}
                        initialPartCollide = {}
                        initialDoorCenter = {}
                        gateWasEnabledPrompt = {}
                        savedPromptState = {}
                        leverCache.cachedExitGates = {}
                        leverCache.lastGateCacheTick = 0
                        leverCache.lastGateFallbackTick = 0
                        leverCache.lastGenFallbackTick4C = 0
                        leverCache.cachedFixedStatus = 0
                        leverCache.cachedTotalGens = 0
                        leverCache.lastFixedCheckTick = 0
                        unreadyLockoutUntil = 0
                        sawMultiGensLeft = false
                        escapetimeTriggeredTick = 0
                        lastFixedSeen = -1
                        failCount = 0
                        autoLeverRetryStep = 0
                        autoLeverOrigCFrame = nil
                        autoLeverHoldPos = nil
                        clearHoldConns()
                        autoLeverPoint = nil
                        autoLeverModel = nil
                        autoLeverFloorY = nil
                        vdESPState.autoLeverEXPaused = false
                        vdESPState.autoLeverEXWantsPriority = false
                        vdESPState.autoLeverEXHoldPos = nil
                        clearMarker()
                    end

                    local hum = myChar:FindFirstChildOfClass("Humanoid")
                    local myHrp = myChar:FindFirstChild("HumanoidRootPart")
                    if not myHrp or not hum or hum.Health <= 0 then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        clearMarker()
                        task.wait(0.75)
                        return
                    end

                    -- Hard Killer / Lobby / Loading Lockout: Killer NEVER goes to gates, and wait cleanly during map load
                    local isKillerSelf = (vdESPState.isActualKiller and vdESPState.isActualKiller())
                        or (vdESPState.isAnyKillerFeatureActive and vdESPState.isAnyKillerFeatureActive())
                    local curRole = vdESPState.detectRole and vdESPState.detectRole()
                    local isLoadingIntro = vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()
                    if isKillerSelf or curRole ~= "Survivor" or isLoadingIntro then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        clearMarker()
                        if isKillerSelf then
                            vdESPState.autoLeverEXEnabled = false
                            vdESPState.autoExitEXEnabled = false
                            vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1
                        end
                        task.wait(0.75)
                        return
                    end

                    if isYieldedByOtherFeatures(myChar, nil) then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        clearMarker()
                        task.wait(0.65)
                        return
                    end

                    local fixedGens, _ = getFixedGeneratorStatus(myChar)
                    -- Zero-lag idle sleep: when only Auto Exit EX is waiting early-game (< 4 gens, no Escapetime), skip gate scanning
                    if not vdESPState.autoLeverEXEnabled and escapetimeTriggeredTick == 0 and fixedGens < 4 then
                        clearHoldConns()
                        task.wait(0.75)
                        return
                    end

                    local allGates = collectExitLevers(myChar)
                    local openGates = {}
                    local openScoreByGate = {}
                    local closedGates = {}
                    local accessibleGates = {}

                    local killer = getKiller and getKiller()
                    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
                    local kPos = kHrp and kHrp.Position or nil
                    local safeDist = tonumber(vdESPState.autoFleeDistance) or 100

                    for _, g in ipairs(allGates) do
                        local done = isGateCompleted(g)
                        if done then
                            table.insert(openGates, g)
                            openScoreByGate[g] = 2000
                        else
                            table.insert(closedGates, g)
                            if isGateAccessible(g) then
                                table.insert(accessibleGates, g)
                            end
                        end
                    end

                    -- Multi-gate physics + prompt + light classifier when Escapetime or endgame is active
                    if #openGates == 0 and #allGates > 0 and vdESPState.autoExitEXEnabled and (escapetimeTriggeredTick > 0 or fixedGens >= 4) then
                        for _, g in ipairs(allGates) do
                            local isOpenRay, clearLanes, blockedLanes = probeGateCorridorOpen(g, myChar)
                            local allDisabled = (#g.prompts > 0)
                            for _, p in ipairs(g.prompts) do
                                if p and p.Parent and p.Enabled == true then
                                    allDisabled = false
                                    break
                                end
                            end
                            local wasEnabled = g.model and gateWasEnabledPrompt[g.model] == true
                            local greenLight = hasGreenGateIndicator(g)

                            local sc = 0
                            if isOpenRay then
                                sc = sc + 900 + (clearLanes * 60) - (blockedLanes * 80)
                            elseif blockedLanes >= 2 then
                                sc = sc - 900
                            end
                            if #g.prompts > 0 then
                                if allDisabled then
                                    sc = sc + (wasEnabled and 750 or 400)
                                else
                                    sc = sc - 350
                                end
                            end
                            if greenLight then
                                sc = sc + 250
                            end

                            if sc >= 250 then
                                table.insert(openGates, g)
                                openScoreByGate[g] = sc
                            end
                        end
                    end

                    -- ============================================================
                    -- PRIORITY 1: AUTO EXIT EX (Detect Which Gate Opened & Escape)
                    -- ============================================================
                    if vdESPState.autoExitEXEnabled and #openGates > 0 then
                        local bestOpenGate = nil
                        local bestOpenScore = -math.huge
                        for _, og in ipairs(openGates) do
                            if not isYieldedByOtherFeatures(myChar, og.point, true) then
                                local gp = og.point.Position
                                local md = (myHrp.Position - gp).Magnitude
                                local kd = kPos and (kPos - gp).Magnitude or 200
                                local sc = (openScoreByGate[og] or 1000) + math.min(kd, 160) * 1.2 - md * 0.5
                                if sc > bestOpenScore then
                                    bestOpenScore = sc
                                    bestOpenGate = og
                                end
                            end
                        end

                        if bestOpenGate then
                            local route = computeExitCorridorData(bestOpenGate, myChar)
                            vdESPState.autoLeverEXWantsPriority = true
                            autoLeverPoint = bestOpenGate.point
                            autoLeverModel = bestOpenGate.model
                            autoLeverFloorY = route.entryFloorY
                            setMarker(bestOpenGate.model, bestOpenGate.point, true)
                            preClearConflictingAction(myChar, myHrp)

                            if (tick() - lastExitNotifyTick) >= 5.0 then
                                lastExitNotifyTick = tick()
                                pcall(function()
                                    WindUI:Notify({ Title = "🚪 Auto Exit EX", Content = "Detected open Exit Gate! Moving to escape...", Duration = 2 })
                                end)
                            end

                            -- If far (>18 studs) or underground, silently transit underground to open gate threshold first
                            local distToEntry = (myHrp.Position - route.entrySurfacePos).Magnitude
                            local onSurfaceAtEntry = distToEntry <= 18 and math.abs(myHrp.Position.Y - route.entrySurfacePos.Y) <= 5.5
                            if not onSurfaceAtEntry and vdESPState.microTransitTo then
                                local underApproach = Vector3.new(route.entrySurfacePos.X, (route.entryFloorY or route.entrySurfacePos.Y - 3.1) - 3.5, route.entrySurfacePos.Z)
                                autoLeverTransiting = true
                                autoLeverHoldPos = nil
                                vdESPState.autoLeverEXHoldPos = nil
                                local okUnder = vdESPState.microTransitTo(myChar, myHrp, underApproach, function()
                                    return isStillRunning() and vdESPState.autoExitEXEnabled and not isYieldedByOtherFeatures(myChar, myHrp, true)
                                end, true, 7.5)
                                autoLeverTransiting = false
                                if not okUnder or not isStillRunning() or hasLocalEscaped(myChar) or isYieldedByOtherFeatures(myChar, myHrp, true) then
                                    unlockMotion(myChar, myHrp, true, not isYieldedByOtherFeatures(myChar, nil))
                                    task.wait(0.15)
                                    return
                                end
                            end

                            -- Surface cleanly onto open corridor floor and physically run through clear doorway lane & escape zone
                            autoLeverHoldPos = nil
                            vdESPState.autoLeverEXHoldPos = nil
                            autoLeverTransiting = false
                            setLeverCollisionState(myChar, true)
                            if vdESPState.setMovementBypass then
                                vdESPState.setMovementBypass(myChar, false)
                            end
                            myChar:SetAttribute("isExiting", false)
                            hum.PlatformStand = false
                            if hum.Sit then hum.Sit = false end

                            if (myHrp.Position - route.entrySurfacePos).Magnitude > 6.5 or myHrp.Position.Y < ((route.entryFloorY or 0) - 0.5) then
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                                myHrp.CFrame = CFrame.new(route.entrySurfacePos, route.entrySurfacePos + route.outDir)
                                RunService.Heartbeat:Wait()
                            end

                            local perpDir = Vector3.new(-route.outDir.Z, 0, route.outDir.X)
                            local escapeDone = false
                            for _, wp in ipairs(route.waypoints) do
                                if not isStillRunning() or not vdESPState.autoExitEXEnabled or hasLocalEscaped(myChar) then
                                    escapeDone = true
                                    break
                                end
                                if isYieldedByOtherFeatures(myChar, myHrp, true) then break end

                                local walkStart = tick()
                                local lastCheckPos = myHrp.Position
                                local lastProgressTick = walkStart
                                local sideTries = 0

                                while tick() - walkStart < 2.2 do
                                    if not isStillRunning() or not vdESPState.autoExitEXEnabled then break end
                                    if hasLocalEscaped(myChar) then
                                        escapeDone = true
                                        break
                                    end
                                    if isYieldedByOtherFeatures(myChar, myHrp, true) then break end

                                    local targetWp = wp
                                    if sideTries == 1 then
                                        targetWp = wp + perpDir * 3.5
                                    elseif sideTries == 2 then
                                        targetWp = wp - perpDir * 3.5
                                    end

                                    pcall(function() hum:MoveTo(targetWp) end)
                                    local distFlat = Vector3.new(myHrp.Position.X - targetWp.X, 0, myHrp.Position.Z - targetWp.Z).Magnitude
                                    if distFlat <= 4.0 then
                                        break
                                    end

                                    if (myHrp.Position - lastCheckPos).Magnitude >= 0.75 then
                                        lastCheckPos = myHrp.Position
                                        lastProgressTick = tick()
                                    elseif (tick() - lastProgressTick) >= 0.45 then
                                        sideTries = (sideTries + 1) % 3
                                        lastProgressTick = tick()
                                        if sideTries == 0 then
                                            if vdESPState.microTransitTo then
                                                vdESPState.microTransitTo(myChar, myHrp, Vector3.new(targetWp.X, myHrp.Position.Y, targetWp.Z), function()
                                                    return isStillRunning() and not hasLocalEscaped(myChar)
                                                end, false, 4.5)
                                            else
                                                hum.Jump = true
                                            end
                                            break
                                        end
                                    end
                                    task.wait(0.05)
                                end
                                if escapeDone then break end
                            end

                            clearMarker()
                            vdESPState.autoLeverEXWantsPriority = false
                            if hasLocalEscaped(myChar) then
                                pcall(function()
                                    WindUI:Notify({ Title = "🏁 Auto Exit EX", Content = "Escaped successfully!", Duration = 3 })
                                end)
                                task.wait(0.5)
                            else
                                task.wait(0.15)
                            end
                            return
                        end
                    end

                    -- ============================================================
                    -- PRIORITY 2: AUTO LEVER EX (Pull Switch After 4-5 Gens / Accessible)
                    -- ============================================================
                    if not vdESPState.autoLeverEXEnabled then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        clearMarker()
                        task.wait(0.5)
                        return
                    end

                    if fixedGens ~= lastFixedSeen then
                        if fixedGens > lastFixedSeen then
                            unreadyLockoutUntil = 0
                        end
                        lastFixedSeen = fixedGens
                    end
                    local anyAccessible = #accessibleGates > 0
                    if fixedGens >= 5 or anyAccessible or tick() >= unreadyLockoutUntil then
                        unreadyLockoutUntil = 0
                    end

                    local candidateList = anyAccessible and accessibleGates or closedGates
                    local bestGate = nil
                    local bestGateScore = -math.huge
                    for _, g in ipairs(candidateList) do
                        local kd = kPos and (g.point.Position - kPos).Magnitude or 999
                        local md = (myHrp.Position - g.point.Position).Magnitude
                        local isSafe = (not vdESPState.autoFleeEnabled) or (not kPos) or (kd > safeDist)
                        if isSafe then
                            local sc = math.min(kd, 180) * 0.4 - md
                            if sc > bestGateScore then
                                bestGateScore = sc
                                bestGate = g
                            end
                        end
                    end

                    if not bestGate then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        if autoLeverFloorY and myHrp.Position.Y < (autoLeverFloorY - 0.5) then
                            autoLeverPoint = nil
                            autoLeverModel = nil
                            clearMarker()
                            unlockMotion(myChar, myHrp, true, true)
                        end
                        task.wait(0.3)
                        return
                    end

                    local conditionMet = anyAccessible or (fixedGens >= 4 and tick() >= unreadyLockoutUntil)
                    if not conditionMet then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        clearMarker()
                        task.wait(0.5)
                        return
                    end

                    if isYieldedByOtherFeatures(myChar, bestGate.point) then
                        vdESPState.autoLeverEXWantsPriority = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearMarker()
                        task.wait(0.2)
                        return
                    end

                    -- Prioritize Auto Lever EX above Underground Repair Generator EX
                    vdESPState.autoLeverEXWantsPriority = true
                    if not autoLeverOrigCFrame then
                        autoLeverOrigCFrame = myHrp.CFrame
                    end

                    local targetPt = bestGate.point
                    local targetModel = bestGate.model
                    autoLeverPoint = targetPt
                    autoLeverModel = targetModel
                    autoLeverFloorY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(targetPt.Position.X, targetPt.Position.Y, targetPt.Position.Z, targetModel) or nil

                    local stepMode = autoLeverRetryStep % 3
                    local useSurface = stepMode >= 1
                    local destPos = computeLeverTargetPos(targetPt, targetModel, useSurface)
                    autoLeverTransiting = true
                    autoLeverHoldPos = nil
                    vdESPState.autoLeverEXHoldPos = nil
                    preClearConflictingAction(myChar, myHrp)

                    local arrivedLever = true
                    if vdESPState.microTransitTo then
                        arrivedLever = vdESPState.microTransitTo(myChar, myHrp, destPos, function()
                            return isStillRunning() and vdESPState.autoLeverEXEnabled and targetPt.Parent and not isYieldedByOtherFeatures(myChar, targetPt)
                        end, not useSurface, 6.5)
                    end
                    if not isStillRunning() or not vdESPState.autoLeverEXEnabled or not targetPt.Parent or isYieldedByOtherFeatures(myChar, targetPt) then
                        autoLeverTransiting = false
                        return
                    end
                    if not arrivedLever or (myHrp.Position - destPos).Magnitude > 7.5 then
                        autoLeverTransiting = false
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        failCount = failCount + 1
                        unlockMotion(myChar, myHrp, false, true)
                        if failCount >= 2 then
                            vdESPState.autoLeverEXPaused = true
                            local pauseEnd = tick() + 1.5
                            while tick() < pauseEnd and isStillRunning() and not isYieldedByOtherFeatures(myChar, targetPt) do
                                task.wait(0.05)
                            end
                            failCount = 0
                            autoLeverRetryStep = (autoLeverRetryStep + 1) % 3
                            vdESPState.autoLeverEXPaused = false
                        else
                            task.wait(0.12)
                        end
                        return
                    end

                    autoLeverTransiting = false
                    setMarker(targetModel, targetPt, false)

                    if useSurface then
                        -- Stand naturally on surface facing the lever switch (zero 10,000Hz CFrame lock!)
                        autoLeverHoldPos = nil
                        vdESPState.autoLeverEXHoldPos = nil
                        clearHoldConns()
                        setLeverCollisionState(myChar, true)
                        if vdESPState.setMovementBypass then
                            vdESPState.setMovementBypass(myChar, false)
                        end
                        hum.PlatformStand = false
                        if hum.Sit then hum.Sit = false end
                        myHrp.AssemblyLinearVelocity = Vector3.zero
                        myHrp.AssemblyAngularVelocity = Vector3.zero
                        myHrp.CFrame = CFrame.lookAt(destPos, Vector3.new(targetPt.Position.X, destPos.Y, targetPt.Position.Z))
                        RunService.Heartbeat:Wait()
                    else
                        autoLeverHoldPos = destPos
                        vdESPState.autoLeverEXHoldPos = destPos
                        ensureHoldConns()
                        local settleEnd = tick() + 0.14
                        while tick() < settleEnd and isStillRunning() and targetPt.Parent do
                            enforcePos(0.20)
                            RunService.Heartbeat:Wait()
                        end
                    end

                    local rmt = getVDRemotes and getVDRemotes()
                    local hasLeverRemote = rmt and rmt.Exit and rmt.Exit:FindFirstChild("LeverEvent")
                    if not hasLeverRemote and #bestGate.prompts == 0 then
                        task.wait(0.3)
                        return
                    end

                    local attemptStart = tick()
                    local lastProgressTime = attemptStart
                    local _, lastObservedProg = isGateCompleted(bestGate)
                    local lastPulseSent = 0
                    local requestId = HttpService:GenerateGUID(false)
                    local firedParts = {}

                    local function stopPullRemoteOnly()
                        if hasLeverRemote then
                            for _, fp in ipairs(firedParts) do
                                if fp and fp.Parent then
                                    pcall(function() rmt.Exit.LeverEvent:FireServer(fp, false, requestId, myChar) end)
                                end
                            end
                        end
                        firedParts = {}
                    end

                    local function startPullAttempt()
                        stepMode = autoLeverRetryStep % 3
                        useSurface = stepMode >= 1
                        pcall(function()
                            if myHrp then CollectionService:RemoveTag(myHrp, "doing action") end
                            if myChar then CollectionService:RemoveTag(myChar, "doing action") end
                            if myChar:GetAttribute("isRepairing") == true then myChar:SetAttribute("isRepairing", false) end
                            if myChar:GetAttribute("isExiting") == true then myChar:SetAttribute("isExiting", false) end
                        end)
                        requestId = HttpService:GenerateGUID(false)
                        firedParts = {}
                        if hasLeverRemote then
                            local lpList = bestGate.leverParts or {}
                            local partIdx = (stepMode == 2 and #lpList > 1) and 2 or 1
                            local chosenPt = lpList[partIdx] or targetPt
                            if chosenPt and chosenPt.Parent then
                                table.insert(firedParts, chosenPt)
                                pcall(function()
                                    rmt.Exit.LeverEvent:FireServer(chosenPt, true, requestId, myChar)
                                end)
                            end
                        end
                        local instantHold = (stepMode ~= 2)
                        triggerLeverPrompts(bestGate, instantHold, useSurface)
                    end

                    startPullAttempt()

                    while isStillRunning() and vdESPState.autoLeverEXEnabled and targetPt.Parent and vdESPState.autoLeverEXWantsPriority do
                        if isYieldedByOtherFeatures(myChar, targetPt) then
                            stopPullRemoteOnly()
                            endLeverPrompts(bestGate)
                            myChar:SetAttribute("isExiting", false)
                            vdESPState.autoLeverEXWantsPriority = false
                            autoLeverHoldPos = nil
                            vdESPState.autoLeverEXHoldPos = nil
                            clearMarker()
                            return
                        end

                        local doneNow, progNow = isGateCompleted(bestGate)
                        -- Also abort pulling immediately if Escapetime triggered or ANY gate opened while pulling
                        local anyGateJustOpened = doneNow or progNow >= 99.5 or (escapetimeTriggeredTick >= attemptStart)
                        if not anyGateJustOpened and #allGates > 1 then
                            for _, gChk in ipairs(allGates) do
                                if gChk ~= bestGate and isGateCompleted(gChk) then
                                    anyGateJustOpened = true
                                    break
                                end
                            end
                        end
                        if anyGateJustOpened then
                            if doneNow or progNow >= 99.5 then
                                sessionCompletedLevers[targetPt] = true
                                if targetModel then sessionCompletedLevers[targetModel] = true end
                            end
                            stopPullRemoteOnly()
                            endLeverPrompts(bestGate)
                            myChar:SetAttribute("isExiting", false)
                            clearMarker()
                            failCount = 0
                            autoLeverRetryStep = 0
                            autoLeverHoldPos = nil
                            vdESPState.autoLeverEXHoldPos = nil
                            clearHoldConns()
                            pcall(function()
                                WindUI:Notify({ Title = "✅ Auto Lever EX", Content = vdESPState.autoExitEXEnabled and "Gate open! Heading into Exit..." or "Exit Gate 100% open!", Duration = 2 })
                            end)
                            break
                        end

                        -- Keepalive pull pulse (1.5s) WITHOUT resetting active prompt holds
                        if (tick() - lastPulseSent) >= 1.5 then
                            lastPulseSent = tick()
                            setMarker(targetModel, targetPt, false)
                            if useSurface and (myHrp.Position - destPos).Magnitude > 5.0 then
                                destPos = computeLeverTargetPos(targetPt, targetModel, true)
                                myHrp.CFrame = CFrame.lookAt(destPos, Vector3.new(targetPt.Position.X, destPos.Y, targetPt.Position.Z))
                            end
                            if hasLeverRemote then
                                for _, fp in ipairs(firedParts) do
                                    if fp and fp.Parent then
                                        pcall(function()
                                            rmt.Exit.LeverEvent:FireServer(fp, true, requestId, myChar)
                                        end)
                                    end
                                end
                            end
                        end

                        -- Multi-signal confirmation that lever pull is genuinely running
                        local isServerPulling = (myChar:GetAttribute("isExiting") == true)
                            or (CollectionService and (CollectionService:HasTag(myChar, "doing action") or (myHrp and CollectionService:HasTag(myHrp, "doing action"))))
                        if progNow > (lastObservedProg + 0.01) then
                            lastObservedProg = progNow
                            lastProgressTime = tick()
                            failCount = 0
                        elseif isServerPulling or (lastServerLeverConfirm >= attemptStart and (tick() - lastServerLeverConfirm) <= 3.5) then
                            lastProgressTime = tick()
                            failCount = 0
                        else
                            local stepTimeout = 2.8
                            if stepMode == 2 then
                                local maxOrigHold = 0
                                for _, p in ipairs(bestGate.prompts or {}) do
                                    local st = savedPromptState[p]
                                    local hd = (st and st.hold) or p.HoldDuration or 0
                                    if hd > maxOrigHold then maxOrigHold = hd end
                                end
                                stepTimeout = math.clamp(maxOrigHold + 2.0, 6.0, 22.0)
                            end
                            if (tick() - lastProgressTime) >= stepTimeout then
                            failCount = failCount + 1
                            stopPullRemoteOnly()
                            endLeverPrompts(bestGate)
                            myChar:SetAttribute("isExiting", false)
                            task.wait(0.08)

                            if not isStillRunning() or not targetPt.Parent or isGateCompleted(bestGate) then
                                break
                            end

                            if failCount >= 3 then
                                local curFixed, _ = getFixedGeneratorStatus(myChar)
                                local curAccessible = isGateAccessible(bestGate)
                                local hasGenAutomation = ghostRepairEXEnabled or ghostRepairEnabled or autoRepairEnabled
                                if curFixed < 5 and not curAccessible and hasGenAutomation then
                                    unreadyLockoutUntil = tick() + 10.0
                                    failCount = 0
                                    autoLeverRetryStep = 0
                                    vdESPState.autoLeverEXWantsPriority = false
                                    autoLeverHoldPos = nil
                                    vdESPState.autoLeverEXHoldPos = nil
                                    clearHoldConns()
                                    clearMarker()
                                    task.wait(0.2)
                                    return
                                end

                                vdESPState.autoLeverEXPaused = true
                                autoLeverHoldPos = nil
                                vdESPState.autoLeverEXHoldPos = nil
                                clearHoldConns()
                                unlockMotion(myChar, myHrp, false, true)
                                local pauseEnd = tick() + 1.2
                                while tick() < pauseEnd and isStillRunning() and not isYieldedByOtherFeatures(myChar, targetPt) do
                                    task.wait(0.05)
                                end
                                failCount = 0
                                autoLeverRetryStep = 0
                                vdESPState.autoLeverEXPaused = false
                                break
                            else
                                autoLeverRetryStep = (autoLeverRetryStep + 1) % 3
                                stepMode = autoLeverRetryStep % 3
                                useSurface = stepMode >= 1
                                destPos = computeLeverTargetPos(targetPt, targetModel, useSurface)
                                autoLeverHoldPos = (not useSurface) and destPos or nil
                                vdESPState.autoLeverEXHoldPos = autoLeverHoldPos
                                if useSurface then clearHoldConns() end
                                autoLeverTransiting = true
                                if vdESPState.microTransitTo then
                                    vdESPState.microTransitTo(myChar, myHrp, destPos, function()
                                        return isStillRunning() and targetPt.Parent and not isYieldedByOtherFeatures(myChar, targetPt)
                                    end, not useSurface, 6.5)
                                end
                                autoLeverTransiting = false
                                if useSurface then
                                    setLeverCollisionState(myChar, true)
                                    if vdESPState.setMovementBypass then
                                        vdESPState.setMovementBypass(myChar, false)
                                    end
                                    myHrp.CFrame = CFrame.lookAt(destPos, Vector3.new(targetPt.Position.X, destPos.Y, targetPt.Position.Z))
                                else
                                    ensureHoldConns()
                                end
                                attemptStart = tick()
                                lastProgressTime = attemptStart
                                startPullAttempt()
                            end
                            end
                        end

                        task.wait(0.05)
                    end
                end)

                if not ok then
                    task.wait(0.1)
                end
                task.wait(0.05)
            end

            stopAutoLeverEX()
        end)
    end

    if vdESPState then
        vdESPState.autoLeverEXToggle = V_SurvivorEXSection:Toggle({
            Title = "Auto Lever EX",
            Description = "Underground/surface Exit Gate opener after 4-5 gens fixed or when lever is usable",
            Default = false,
            Callback = function(v)
                if not vdESPState then return end
                vdESPState.autoLeverEXEnabled = v
                if v then
                    autoLeverOrigCFrame = nil
                    sessionCompletedLevers = {}
                    unreadyLockoutUntil = 0
                    startAutoLeverEX()
                else
                    vdESPState.autoLeverEXWantsPriority = false
                    autoLeverHoldPos = nil
                    vdESPState.autoLeverEXHoldPos = nil
                    if not vdESPState.autoExitEXEnabled then
                        vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1
                        stopAutoLeverEX()
                    end
                end
            end
        })

        vdESPState.autoExitEXToggle = V_SurvivorEXSection:Toggle({
            Title = "Auto Exit EX",
            Description = "Automatically moves underground to an opened Exit Gate and escapes cleanly (Survivors only)",
            Default = false,
            Callback = function(v)
                if not vdESPState then return end
                vdESPState.autoExitEXEnabled = v
                if v then
                    startAutoLeverEX()
                else
                    if not vdESPState.autoLeverEXEnabled then
                        vdESPState.autoLeverEXSession = (vdESPState.autoLeverEXSession or 0) + 1
                        stopAutoLeverEX()
                    end
                end
            end
        })
    end
end)

V_ObjectiveSection:Slider({
    Title = "Ghost Depth Offset",
    Description = "Depth in studs below the generator repair point (0.5 to 3.5 studs, default 3.2). Deeper than ~4 studs is outside the radius the server accepts, so the repair would never start.",
    Step = 0.1,
    Value = {
        Min = 0.5,
        Max = 3.5,
        Default = 3.2,
    },
    Callback = function(v)
        ghostDepthOffset = tonumber(v) or 3.2
        if vdESPState then vdESPState.ghostDepthOffset = ghostDepthOffset end
    end
})

V_ObjectiveSection:Slider({
    Title = "Ghost Repair Speed",
    Description = "Interval between skillcheck progression boosts (0.3s Fast - 2.0s Legit)",
    Step = 0.1,
    Value = {
        Min = 0.3,
        Max = 2.0,
        Default = 0.8,
    },
    Callback = function(v)
        ghostRepairPulseInterval = tonumber(v) or 0.8
    end
})

-- Registered on vdESPState so the Survivor role auto-apply can switch it back ON
-- (BUG: the auto-apply used to leave "Auto Return to Surface" untouched, so the
--  Survivor automation could stay buried underground with no way back to the surface).
--
-- The Callback receives the NEW switch state as its argument (the vendored windui.lua
-- fires the user Callback with the state it just wrote, windui.lua:6770-6774).
-- `toggleRef.Value` is only used as a fallback for API variants that pass no payload.
--
-- BUG (v1.48): the vendored windui.lua bound the "fire the Callback" flag to the WRONG
-- argument slot, so a USER CLICK never ran this Callback - the switch visually flipped
-- while `ghostAutoReturn` stayed stale (the feature "did not turn on"). That library bug
-- is fixed in windui.lua (ai.Set now forwards state/isCallback/isAnim correctly).
do
    local toggleRef = nil
    local function onAutoReturnSurfaceToggle(v)
        local state = v
        if state == nil and toggleRef then
            state = toggleRef.Value
        end
        state = (state == true)
        -- Tell an automatic push apart from a real user click:
        --   * our own push  -> vdESPState._autoReturnPushedState == state
        --   * user click    -> anything else -> remember it as an explicit choice so the
        --                       automatic Survivor apply never overrides it.
        if vdESPState._autoReturnPushedState ~= nil
            and vdESPState._autoReturnPushedState == state then
            vdESPState._autoReturnPushedState = nil
        else
            vdESPState.autoReturnSurfaceUserChoice = state
        end
        ghostAutoReturn = state
    end
    toggleRef = V_ObjectiveSection:Toggle({
        Title = "Auto Return to Surface",
        Description = "Safely teleports you back to your starting spot once generators are completed or feature is turned off.",
        Default = true,
        Callback = onAutoReturnSurfaceToggle
    })
    vdESPState.autoReturnSurfaceToggle = toggleRef
    -- Seed the behaviour: WindUI never runs the Callback at creation (the initial Set()
    -- passes isCallback=false), so the feature flag is set explicitly here as well.
    ghostAutoReturn = true
    vdESPState.autoReturnSurfaceUserChoice = nil
    if vdESPState.setToggleSafe then
        vdESPState._autoReturnPushedState = true
        vdESPState.setToggleSafe(toggleRef, true)
        vdESPState._autoReturnPushedState = nil
    end
    ghostAutoReturn = true
end

-- If the Survivor role was already detected before this toggle existed, apply it now
do
    pcall(function()
        if vdESPState.autoSurvivorEXEnabled and vdESPState.lastAppliedEXRole == "Survivor" then
            local role = vdESPState.detectRole and vdESPState.detectRole()
            if role == "Survivor" and vdESPState.applyAutoReturnSurface then
                -- v1.49: force ON - the Survivor feature buries the character and there
                -- must always be a way back to the surface.
                vdESPState.applyAutoReturnSurface(true, true)
            end
        end
    end)
end


-- ============================================================
-- 5. AUTO PALLET STUN
-- ============================================================
-- Unified autoPalletEnabled
pcall(function()
local function findNearbyPallets()
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return {} end

    local pallets = {}
    for _, obj in ipairs(workspace:GetDescendants()) do
        if obj.Name:lower():find("pallet") and (obj:FindFirstChild("DropPoint") or obj:FindFirstChildWhichIsA("BasePart")) then
            local part = obj:FindFirstChild("DropPoint") or obj:FindFirstChildWhichIsA("BasePart")
            if part and (myHrp.Position - part.Position).Magnitude <= 16 then
                table.insert(pallets, { model = obj, dropPoint = part })
            end
        end
    end
    return pallets
end

V_CombatSection:Toggle({
    Title = "Auto Pallet Stun",
    Description = "Drops pallet when killer steps into the stun radius",
    Default = false,
    Callback = function(v)
        autoPalletEnabled = v
        palletSession = palletSession + 1
        local thisSession = palletSession
        local remotes = getVDRemotes()

        if not v then
            return
        end

        task.spawn(function()
            while autoPalletEnabled and (palletSession == thisSession) and scriptRunning do
                pcall(function()
                    local killer = getKiller()
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")

                    if killer and killer:FindFirstChild("HumanoidRootPart") and myHrp then
                        local kHrp = killer.HumanoidRootPart
                        local pallets = findNearbyPallets()

                        for _, p in ipairs(pallets) do
                            local killerToPallet = (kHrp.Position - p.dropPoint.Position).Magnitude
                            if killerToPallet <= 12 and remotes.Pallet and remotes.Pallet:FindFirstChild("PalletDropEvent") then
                                local guid = HttpService:GenerateGUID(false)
                                remotes.Pallet.PalletDropEvent:FireServer(p.dropPoint, myHrp.Position, myHrp.CFrame.LookVector, guid, myChar)
                                WindUI:Notify({ Title = "🪵 Pallet Stun!", Content = "Dropped pallet on Killer!", Duration = 2 })
                                task.wait(1.5)
                                break
                            end
                        end
                    end
                end)
                task.wait(0.1)
            end
        end)
    end
})

-- ============================================================
-- 6. AUTO PARRY (PERFECT DIRECTIONAL COUNTER & DEFENSE)
-- ============================================================
-- Unified autoParryEnabled
local lastParryTime = 0

local function isKillerAttackingState(killer, myHrp)
    if not killer then return false end
    local kHrp = killer:FindFirstChild("HumanoidRootPart")
    if not kHrp or not myHrp then return false end

    local dist = (myHrp.Position - kHrp.Position).Magnitude
    if dist > 14.5 then return false end

    -- 1. Check Killer's Humanoid Playing Animation Tracks
    -- In Violence District, attacks, lunges, and weapon swings use Action or higher AnimationPriority!
    local hum = killer:FindFirstChildOfClass("Humanoid")
    local anim = hum and hum:FindFirstChildOfClass("Animator")
    if anim then
        for _, track in ipairs(anim:GetPlayingAnimationTracks()) do
            local priority = track.Priority
            local prioVal = (typeof(priority) == "EnumItem") and priority.Value or 0
            -- Enum.AnimationPriority.Action is 2 (Action2=3, Action3=4, Action4=5, Idle=0, Movement=1)
            if prioVal >= 2 then
                if track.WeightCurrent > 0.05 and track.TimePosition < (track.Length > 0 and track.Length * 0.85 or 0.7) then
                    return true
                end
            end

            -- Track name fallback (in case named track asset is replicated)
            local name = (track.Name or ""):lower()
            if name:find("attack") or name:find("slash") or name:find("swing")
                or name:find("lunge") or name:find("hit") or name:find("strike")
                or name:find("machete") or name:find("cleaver") or name:find("axe") then
                return true
            end
        end
    end

    -- 2. Killer Lunging / Sprint-Strike Check (High Velocity Facing Me)
    local kLook = kHrp.CFrame.LookVector
    local toMe = (myHrp.Position - kHrp.Position)
    if toMe.Magnitude > 0 then
        local toMeDir = toMe.Unit
        local facingDot = kLook:Dot(toMeDir)
        local vel = kHrp.AssemblyLinearVelocity
        local speedTowardsMe = vel:Dot(toMeDir)

        -- If killer is facing survivor (dot > 0.4) and surging forward at attack speed within 10.5 studs
        if facingDot > 0.4 and speedTowardsMe > 14.5 and dist <= 10.5 then
            return true
        end
    end

    -- 3. Killer Weapon Motion / Right Arm Angle Swing
    local rightArm = killer:FindFirstChild("Right Arm") or killer:FindFirstChild("RightHand")
    if rightArm and dist <= 11.5 then
        local kForward = kHrp.CFrame.LookVector
        local armForward = rightArm.CFrame.LookVector
        if kForward:Dot(armForward) > 0.6 and (kHrp.Position - rightArm.Position).Magnitude > 1.2 then
            local toMeDir = (myHrp.Position - kHrp.Position).Unit
            if kForward:Dot(toMeDir) > 0.35 then
                return true
            end
        end
    end

    return false
end

local function findParryDefensiveTool()
    local myChar = player.Character
    local backpack = player:FindFirstChild("Backpack")
    local candidateNames = {
        "Parrying Dagger", "ParryingDagger", "Dagger",
        "Riot Shield", "RiotShield", "Shield",
        "Flashlight"
    }

    if myChar then
        for _, name in ipairs(candidateNames) do
            local t = myChar:FindFirstChild(name)
            if t and t:IsA("Tool") then return t, "char" end
        end
        for _, item in ipairs(myChar:GetChildren()) do
            if item:IsA("Tool") then
                local low = item.Name:lower()
                if low:find("parry") or low:find("dagger") or low:find("shield") or low:find("flashlight") then
                    return item, "char"
                end
            end
        end
    end

    if backpack then
        for _, name in ipairs(candidateNames) do
            local t = backpack:FindFirstChild(name)
            if t and t:IsA("Tool") then return t, "backpack" end
        end
        for _, item in ipairs(backpack:GetChildren()) do
            if item:IsA("Tool") then
                local low = item.Name:lower()
                if low:find("parry") or low:find("dagger") or low:find("shield") or low:find("flashlight") then
                    return item, "backpack"
                end
            end
        end
    end

    return nil, nil
end

V_CombatSection:Toggle({
    Title = "Auto Parry",
    Description = "Automatically snaps direction & parries incoming killer attacks, lunges, & swings",
    Default = false,
    Callback = function(v)
        autoParryEnabled = v
        parrySession = parrySession + 1
        local thisSession = parrySession
        local remotes = getVDRemotes()

        if not v then
            return
        end

        task.spawn(function()
            while autoParryEnabled and (parrySession == thisSession) and scriptRunning do
                pcall(function()
                    if isPlayerKiller and isPlayerKiller() then
                        task.wait(1)
                        return
                    end

                    local killer = getKiller()
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")

                    if killer and killer:FindFirstChild("HumanoidRootPart") and myHrp then
                        local kHrp = killer.HumanoidRootPart
                        local dist = (myHrp.Position - kHrp.Position).Magnitude
                        local attacking = isKillerAttackingState(killer, myHrp)

                        -- Trigger parry ONLY when killer is actively attacking within reach (<= 13 studs)
                        -- and cooldown has passed (at least 1.4s matching weapon recharge)
                        if attacking and dist <= 13.0 and (tick() - lastParryTime > 1.4) then
                            lastParryTime = tick()

                            -- 1. Face directly toward the Killer (Mandatory for parry in Violence District)
                            local targetLook = Vector3.new(kHrp.Position.X, myHrp.Position.Y, kHrp.Position.Z)
                            myHrp.CFrame = CFrame.lookAt(myHrp.Position, targetLook)

                            -- Also snap camera look at killer
                            pcall(function()
                                local cam = workspace.CurrentCamera
                                if cam then
                                    cam.CFrame = CFrame.lookAt(cam.CFrame.Position, kHrp.Position + Vector3.new(0, 1.2, 0))
                                end
                            end)

                            -- 2. Equip defensive parrying tool
                            local parryTool, location = findParryDefensiveTool()
                            if parryTool and location == "backpack" then
                                parryTool.Parent = myChar
                            end

                            -- 3. Fire Official Violence District Parrying Remotes
                            pcall(function()
                                if remotes.Items then
                                    -- Parrying Dagger Remote
                                    local daggerFolder = remotes.Items:FindFirstChild("Parrying Dagger") or remotes.Items:FindFirstChild("ParryingDagger")
                                    if daggerFolder and daggerFolder:FindFirstChild("parry") then
                                        daggerFolder.parry:FireServer(myChar)
                                    end

                                    -- Riot Shield Remote
                                    local shieldFolder = remotes.Items:FindFirstChild("Riot Shield") or remotes.Items:FindFirstChild("RiotShield")
                                    if shieldFolder and shieldFolder:FindFirstChild("Rush") then
                                        shieldFolder.Rush:FireServer(myChar)
                                    end

                                    -- Flashlight Stun Remote
                                    if remotes.Items:FindFirstChild("Flashlight") and remotes.Items.Flashlight:FindFirstChild("Activate") then
                                        remotes.Items.Flashlight.Activate:FireServer(true, kHrp.Position)
                                    end
                                end
                            end)

                            -- 4. Native Keybind & Mouse Item Trigger (ParryClient listener: MouseButton2 / Item)
                            pcall(function()
                                if VirtualInputManager and typeof(VirtualInputManager.SendMouseButtonEvent) == "function" then
                                    VirtualInputManager:SendMouseButtonEvent(0, 0, 1, true, game, 0)
                                    task.wait(0.02)
                                    VirtualInputManager:SendMouseButtonEvent(0, 0, 1, false, game, 0)
                                end
                            end)

                            -- 5. Tool:Activate() call
                            if parryTool then
                                pcall(function() parryTool:Activate() end)
                            end

                            -- 6. Mobile GUI Button trigger (ItemFrame / Survivor-mob item action)
                            pcall(function()
                                local pg = player:FindFirstChild("PlayerGui")
                                if pg then
                                    for _, guiName in ipairs({"Survivor-mob", "Survivor", "MobileGui"}) do
                                        local g = pg:FindFirstChild(guiName)
                                        if g then
                                            for _, btn in ipairs(g:GetDescendants()) do
                                                if btn:IsA("GuiButton") and (btn.Name:lower():find("item") or btn.Name:lower():find("parry") or btn.Name:lower():find("use")) then
                                                    if typeof(firesignal) == "function" then
                                                        firesignal(btn.MouseButton1Down)
                                                        firesignal(btn.Activated)
                                                    end
                                                end
                                            end
                                        end
                                    end
                                end
                            end)

                            WindUI:Notify({ Title = "Auto Parry!", Content = "Parried Killer attack (" .. string.format("%.1f", dist) .. " studs)!", Duration = 2 })
                        end
                    end
                end)
                task.wait(0.015)
            end
        end)
    end
})

-- ============================================================
-- 7. AUTO AIM (AIM AT KILLER)
-- ============================================================
local autoAimEnabled = false
local aimConn

V_CombatSection:Toggle({
    Title = "Auto Aim (Killer)",
    Description = "Locks camera directly at the Killer (for items/flashlight)",
    Default = false,
    Callback = function(v)
        autoAimEnabled = v
        if aimConn then
            pcall(function() aimConn:Disconnect() end)
            aimConn = nil
        end

        if not v then
            return
        end

        aimConn = RunService.RenderStepped:Connect(function()
            if not autoAimEnabled then return end
            pcall(function()
                local killer = getKiller()
                if killer and killer:FindFirstChild("HumanoidRootPart") then
                    local cam = workspace.CurrentCamera
                    local targetPos = killer.HumanoidRootPart.Position + Vector3.new(0, 1.5, 0)
                    cam.CFrame = CFrame.new(cam.CFrame.Position, targetPos)
                end
            end)
        end)
    end
})

-- ============================================================
-- AUTO DODGE KILLER (INSTANT TELEPORT 17 STUDS BEHIND KILLER)
-- ============================================================
-- Unified autoDodgeEnabled
local autoDodgeDistance = 18
local autoDodgeCooldown = 0.35
local lastDodgeTime = 0

V_CombatSection:Toggle({
    Title = "Auto Dodge Killer",
    Description = "Instantly teleports always 17 studs behind Killer when detected nearby",
    Default = false,
    Callback = function(v)
        autoDodgeEnabled = v
        dodgeSession = dodgeSession + 1
        local thisSession = dodgeSession

        if not v then
            return
        end

        task.spawn(function()
            while autoDodgeEnabled and (dodgeSession == thisSession) and scriptRunning do
                pcall(function()
                    if not scriptRunning or not autoDodgeEnabled then return end
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
                    if not myHrp or not hum or hum.Health <= 0 then return end

                    -- Do not dodge if player is currently the Killer
                    if isPlayerKiller and isPlayerKiller() then return end

                    local killer = getKiller()
                    if killer and killer:FindFirstChild("HumanoidRootPart") and killer ~= myChar then
                        local kHrp = killer.HumanoidRootPart
                        local dist = (myHrp.Position - kHrp.Position).Magnitude

                        if dist <= autoDodgeDistance and (tick() - lastDodgeTime >= autoDodgeCooldown) then
                            -- Target position: always 17 studs directly behind Killer
                            local behindDir = -kHrp.CFrame.LookVector
                            local targetBehind = kHrp.Position + (behindDir * 17)

                            local rayParams = RaycastParams.new()
                            rayParams.FilterType = Enum.RaycastFilterType.Exclude
                            rayParams.FilterDescendantsInstances = { killer, myChar }
                            rayParams.IgnoreWater = true

                            -- Wall & Obstacle detection behind killer to prevent clipping into walls
                            if not noClipEnabled then
                                local hit = workspace:Raycast(kHrp.Position, behindDir * 17.5, rayParams)
                                if hit and hit.Instance and hit.Instance.CanCollide and hit.Instance.Transparency < 0.95 and not hit.Instance:IsA("Terrain") then
                                    targetBehind = hit.Position + (hit.Normal * 2.0)
                                end
                            end

                            -- Ground check to ensure valid floor height
                            local groundRay = workspace:Raycast(targetBehind + Vector3.new(0, 4, 0), Vector3.new(0, -12, 0), rayParams)
                            if groundRay and groundRay.Position then
                                targetBehind = groundRay.Position + Vector3.new(0, 1.8, 0)
                            end

                            local distToBehind = (myHrp.Position - targetBehind).Magnitude
                            local isFacingMe = kHrp.CFrame.LookVector:Dot((myHrp.Position - kHrp.Position).Unit) > -0.2

                            if distToBehind > 2.0 or isFacingMe then
                                lastDodgeTime = tick()
                                -- Reset linear and angular velocities to stop forward momentum
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                                -- Instantly teleport 17 studs behind killer facing killer's back
                                myHrp.CFrame = CFrame.lookAt(targetBehind, kHrp.Position)
                            end
                        end
                    end
                end)
                task.wait(0.03)
            end
        end)
    end
})

V_CombatSection:Slider({
    Title = "Dodge Trigger Distance",
    Description = "Distance in studs to trigger auto dodge behind Killer (1 - 40 studs)",
    Step = 1,
    Value = {
        Min = 1,
        Max = 40,
        Default = 15,
    },
    Callback = function(val)
        autoDodgeDistance = tonumber(val) or 15
    end
})
end)

-- ============================================================
-- AUTO FLEE KILLER (1 - 300 STUDS STANDALONE SAFE ESCAPE)
-- ============================================================
pcall(function()
    local CollectionService = game:GetService("CollectionService")

    local fleeSteppedConn = nil
    local fleeHeartbeatConn = nil
    local fleeTransiting = false
    local fleePaused = false
    local fleeGroundY = nil

    local function unlockFleeConstraints(myChar, myHrp, restoreCollision)
        pcall(function()
            if myHrp then
                if myHrp.Anchored then
                    vdESPState.lastServerAnchorTick = tick()
                    myHrp.Anchored = false
                end
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                pcall(function() CollectionService:RemoveTag(myHrp, "doing action") end)
            end
            if myChar then
                if myChar:GetAttribute("AC_ServerAnchor") ~= nil then
                    vdESPState.lastACAnchorTick = tick()
                    vdESPState.lastServerAnchorTick = tick()
                end
                myChar:SetAttribute("isRepairing", false)
                myChar:SetAttribute("isHealing", false)
                myChar:SetAttribute("isUnhooking", false)
                myChar:SetAttribute("isExiting", false)
                myChar:SetAttribute("Rooted", false)
                myChar:SetAttribute("Immobile", false)
                myChar:SetAttribute("AC_ServerAnchor", nil)
                pcall(function() CollectionService:RemoveTag(myChar, "doing action") end)
                local hum = myChar:FindFirstChildOfClass("Humanoid")
                if hum then
                    hum.PlatformStand = false
                end
                for _, part in ipairs(myChar:GetDescendants()) do
                    if part:IsA("BasePart") then
                        if restoreCollision ~= false then
                            if part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" then
                                part.CanCollide = true
                            end
                        elseif part.CanCollide then
                            part.CanCollide = false
                        end
                    end
                end
            end
        end)
    end

    local function enforceFleeUndergroundPos(tol)
        if not vdESPState.autoFleeEnabled or fleeTransiting or fleePaused then return false end
        if vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro() then return false end
        local holdPos = vdESPState.autoFleeHoldPos
        if not holdPos then return false end
        local myChar = player.Character
        local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if not myChar or not myHrp or not hum or hum.Health <= 0 then return false end
        if isCharacterKnocked(myChar) or isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
            return false
        end
        if vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking then
            return false
        end

        if myHrp.Anchored or myChar:GetAttribute("AC_ServerAnchor") ~= nil then
            vdESPState.lastServerAnchorTick = tick()
            if myChar:GetAttribute("AC_ServerAnchor") ~= nil then
                vdESPState.lastACAnchorTick = tick()
            end
        end

        local horizDrift = Vector3.new(myHrp.Position.X - holdPos.X, 0, myHrp.Position.Z - holdPos.Z).Magnitude
        local recentAnchor = (tick() - math.max(vdESPState.lastServerAnchorTick or 0, vdESPState.lastACAnchorTick or 0)) < 1.2
        if horizDrift > 10.5 and recentAnchor then
            -- Release stale local hold if server anchored/rejected real body so Survivor POV matches Killer POV & retries cleanly
            vdESPState.autoFleeHoldPos = nil
            return false
        end

        if vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, true)
        end
        if myHrp.CanCollide or myHrp.Anchored then
            unlockFleeConstraints(myChar, myHrp, false)
        end
        local realDist = (myHrp.Position - holdPos).Magnitude
        if realDist > (tol or 0.25) or myHrp.Anchored then
            myHrp.Anchored = false
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.CFrame = CFrame.new(holdPos)
            return false
        end
        myHrp.AssemblyLinearVelocity = Vector3.zero
        myHrp.AssemblyAngularVelocity = Vector3.zero
        return true
    end

    local function stopAutoFleeEngine(restoreSurface)
        vdESPState.autoFleeBlocking = false
        vdESPState.autoFleePauseUntil = 0
        vdESPState.autoFleeHoldPos = nil
        fleeTransiting = false
        fleePaused = false
        if fleeSteppedConn then pcall(function() fleeSteppedConn:Disconnect() end) fleeSteppedConn = nil end
        if fleeHeartbeatConn then pcall(function() fleeHeartbeatConn:Disconnect() end) fleeHeartbeatConn = nil end
        pcall(function()
            local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            local captured = myChar and ((vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) or isCharacterHooked(myChar))
            local otherHolding = ghostEXHoldPos ~= nil
                or vdESPState.rescueEXHoldPos ~= nil
                or vdESPState.autoLeverEXHoldPos ~= nil
                or vdESPState.fleeKnockHoldPos ~= nil
            if myChar and myHrp and not captured and not otherHolding then
                if restoreSurface and fleeGroundY and myHrp.Position.Y < (fleeGroundY - 0.5) then
                    myHrp.CFrame = CFrame.new(myHrp.Position.X, fleeGroundY + 3.2, myHrp.Position.Z)
                end
                unlockFleeConstraints(myChar, myHrp, true)
                if vdESPState.setMovementBypass then
                    vdESPState.setMovementBypass(myChar, false)
                end
                if unlockCameraAndMovement then
                    unlockCameraAndMovement()
                end
            end
        end)
        fleeGroundY = nil
    end

    local cachedSafeNodes = {}
    local cachedGenFloors = setmetatable({}, { __mode = "k" })
    local lastCacheRefreshAt = 0
    local cachedCharRef = nil

    local function getCachedUndergroundDepth()
        return math.clamp(math.max(7.0, 5.2), 5.2, 10.0)
    end

    local function computeGenUndergroundPoint(pt)
        local gm = (getGeneratorModel and getGeneratorModel(pt)) or pt.Parent
        local pos, floorY = vdESPState.computeGenUndergroundPoint(pt, gm, math.clamp(7.0, 5.6, 7.6), cachedGenFloors[pt])
        if floorY and not cachedGenFloors[pt] then
            cachedGenFloors[pt] = floorY
        end
        return pos, floorY or (pt.Position.Y - 3.5)
    end

    local function refreshSafeNodeCache(refPos)
        local rp = vdESPState.buildMapRayParams(nil)
        local anchors = {}
        local minY, maxY = math.huge, -math.huge

        local function pushAnchor(pos)
            table.insert(anchors, pos)
            if pos.Y < minY then minY = pos.Y end
            if pos.Y > maxY then maxY = pos.Y end
        end

        pcall(function()
            for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:FindFirstAncestor("Lobby") then
                    pushAnchor(pt.Position)
                    if not cachedGenFloors[pt] and vdESPState.findFloorYBelow then
                        local gm = (getGeneratorModel and getGeneratorModel(pt)) or pt.Parent
                        local fy = vdESPState.findFloorYBelow(pt.Position.X, pt.Position.Y, pt.Position.Z, gm)
                        if fy then cachedGenFloors[pt] = fy end
                    end
                end
            end
            for _, pt in ipairs(CollectionService:GetTagged("UnhookPoint")) do
                if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:FindFirstAncestor("Lobby") then
                    pushAnchor(pt.Position)
                end
            end
            local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
            if map then
                for _, folderName in ipairs({ "Generators", "new Generators", "generators", "Hooks", "Exits", "ExitGates", "Gates" }) do
                    local f = map:FindFirstChild(folderName)
                    if f then
                        for _, child in ipairs(f:GetChildren()) do
                            local p = child:IsA("BasePart") and child or (child:IsA("Model") and (child.PrimaryPart or child:FindFirstChildWhichIsA("BasePart")))
                            if p then pushAnchor(p.Position) end
                        end
                    end
                end
            end
        end)

        if minY == math.huge then
            local baseY = refPos and refPos.Y or 0
            minY = baseY - 35
            maxY = baseY + 35
        end

        local nodes = {}
        local function sampleNode(x, yHint, z)
            local hit = workspace:Raycast(Vector3.new(x, yHint + 28, z), Vector3.new(0, -85, 0), rp)
            if not hit or not hit.Instance then return end
            if not hit.Instance.CanCollide or hit.Instance:FindFirstAncestor("Lobby") then return end
            if hit.Normal.Y < 0.65 then return end
            if hit.Position.Y < (minY - 18) or hit.Position.Y > (maxY + 38) then return end
            local upHit = workspace:Raycast(hit.Position + Vector3.new(0, 1.5, 0), Vector3.new(0, 4.2, 0), rp)
            if upHit and upHit.Instance and upHit.Instance.CanCollide then return end
            table.insert(nodes, {
                groundPos = hit.Position + Vector3.new(0, 3.2, 0),
                floorY = hit.Position.Y
            })
        end

        for i = 1, math.min(#anchors, 32) do
            local a = anchors[i]
            sampleNode(a.X + 2.5, a.Y, a.Z + 2.5)
        end

        local center = refPos or (anchors[1] or Vector3.new(0, 10, 0))
        for _, rad in ipairs({ 75, 130, 195, 260 }) do
            for aIdx = 0, 7 do
                local ang = aIdx * (math.pi / 4)
                sampleNode(center.X + math.cos(ang) * rad, center.Y, center.Z + math.sin(ang) * rad)
            end
        end

        if #nodes > 0 then
            cachedSafeNodes = nodes
            lastCacheRefreshAt = tick()
        end
    end

    local function pickFastUndergroundTarget(myChar, myPos, kPos, minSafeDist)
        local safeGoal = minSafeDist or 100
        -- 1. If Underground Repair Generator EX is active, pick highest-scoring safe generator (avoiding crossing Killer!)
        if ghostRepairEXEnabled and not vdESPState.ghostEXPaused then
            local bestGenPos, bestGenFloorY, bestGenKDist, bestGenScore = nil, nil, -1, -math.huge
            pcall(function()
                for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                    if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:IsDescendantOf(myChar) and not pt:FindFirstAncestor("Lobby") then
                        local done = isGeneratorCompleted and isGeneratorCompleted(pt)
                        if not done then
                            local genPos, genFY = computeGenUndergroundPoint(pt)
                            if genPos then
                                local sc, kd = vdESPState.scoreEscapeRoute(myPos, genPos, kPos, safeGoal)
                                if kd >= (safeGoal + 16) and sc > bestGenScore then
                                    bestGenScore = sc
                                    bestGenKDist = kd
                                    bestGenPos = genPos
                                    bestGenFloorY = genFY
                                end
                            end
                        end
                    end
                end
            end)
            if bestGenPos and bestGenKDist >= (safeGoal + 16) then
                return bestGenPos, bestGenKDist, bestGenFloorY
            end
        end

        -- 2. Otherwise use pre-cached floor nodes scored by path clearance from Killer & safe endpoint distance
        if #cachedSafeNodes == 0 then
            refreshSafeNodeCache(myPos)
        end

        local depth = getCachedUndergroundDepth()
        local bestNode, bestKDist, bestScore = nil, -1, -math.huge
        for _, node in ipairs(cachedSafeNodes) do
            local candUnder = Vector3.new(node.groundPos.X, node.floorY - depth, node.groundPos.Z)
            local sc, kd = vdESPState.scoreEscapeRoute(myPos, candUnder, kPos, safeGoal)
            if sc > bestScore then
                bestScore = sc
                bestKDist = kd
                bestNode = node
            end
        end

        if bestNode then
            local targetPos = Vector3.new(bestNode.groundPos.X, bestNode.floorY - depth, bestNode.groundPos.Z)
            return targetPos, bestKDist, bestNode.floorY
        end

        -- 3. Emergency radial geometric fallback (zero raycast fail-safe)
        local flatAway = Vector3.new(myPos.X - kPos.X, 0, myPos.Z - kPos.Z)
        flatAway = (flatAway.Magnitude >= 0.1) and flatAway.Unit or Vector3.new(1, 0, 0)
        local escapeDist = math.max(safeGoal + 35, 135)
        local fallbackXZ = Vector3.new(kPos.X + flatAway.X * escapeDist, myPos.Y, kPos.Z + flatAway.Z * escapeDist)
        local floorY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(fallbackXZ.X, myPos.Y, fallbackXZ.Z, nil)) or (myPos.Y - 3.0)
        local targetPos = Vector3.new(fallbackXZ.X, floorY - depth, fallbackXZ.Z)
        return targetPos, (targetPos - kPos).Magnitude, floorY
    end

    local function cancelActiveRepairImmediately(myChar, clearTrackedGen)
        local wasRepairing = false
        pcall(function()
            if myChar:GetAttribute("isRepairing") == true or currentGhostEXPoint ~= nil then
                wasRepairing = true
            end
            myChar:SetAttribute("isRepairing", false)
            local hrp = myChar:FindFirstChild("HumanoidRootPart")
            if hrp and CollectionService:HasTag(hrp, "doing action") then
                wasRepairing = true
            end
            if hrp then CollectionService:RemoveTag(hrp, "doing action") end
            CollectionService:RemoveTag(myChar, "doing action")
            local remotes = getVDRemotes and getVDRemotes()
            if lastCapturedGenPoint and remotes and remotes.Generator and remotes.Generator:FindFirstChild("RepairEvent") then
                if hrp and (hrp.Position - lastCapturedGenPoint.Position).Magnitude <= 16.0 then
                    wasRepairing = true
                end
                remotes.Generator.RepairEvent:FireServer(lastCapturedGenPoint, false, nil, lastCapturedRepairRequestId or HttpService:GenerateGUID(false), myChar)
                if clearTrackedGen then
                    lastCapturedGenPoint = nil
                    lastCapturedRepairRequestId = nil
                end
            end
        end)
        return wasRepairing
    end

    local fleePendingGlide = false

    local function waitRepairUnlock(myChar, myHrp)
        local exited = cancelActiveRepairImmediately(myChar, true)
        if exited then
            local unlockDeadline = tick() + 0.18
            while tick() < unlockDeadline do
                local stillTagged = myHrp and CollectionService and CollectionService:HasTag(myHrp, "doing action")
                local stillAttr = myChar and (myChar:GetAttribute("isRepairing") == true)
                if not stillTagged and not stillAttr then
                    break
                end
                task.wait(0.02)
            end
            cancelActiveRepairImmediately(myChar, true)
            task.wait(0.04)
        end
    end

    local function buryLocallyOnDangerFrame(myChar, myHrp, kHrp)
        local wasRepairing = cancelActiveRepairImmediately(myChar, false)
        vdESPState.autoFleeBlocking = true
        vdESPState.autoFleePauseUntil = tick() + 1.5
        ghostEXHoldPos = nil
        fleePendingGlide = true

        -- Mode 1 (In-Place D12/S17) & Mode 2 (Surface Smart) let worker cleanly unlock repair first without sudden jumps
        if (vdESPState.autoFleeMode or "Underground In-Place (D12/S17)") ~= "Underground Map Transit" then
            return
        end

        local curPos = myHrp.Position
        local localFloorY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(curPos.X, curPos.Y + 4, curPos.Z, nil)) or (curPos.Y - 3.0)
        fleeGroundY = localFloorY
        if vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, true)
        end
        unlockFleeConstraints(myChar, myHrp, false)

        -- Immediate <= 19-stud deep underground evade when Killer is dangerously close & not locked in repair
        local recentAnchor = (tick() - math.max(vdESPState.lastServerAnchorTick or 0, vdESPState.lastACAnchorTick or 0)) < 2.0
        if not wasRepairing and not recentAnchor and kHrp and kHrp.Parent then
            local kPos = kHrp.Position
            local curKDist = (curPos - kPos).Magnitude
            local depth = math.clamp(math.max(7.0, 6.4), 6.4, 8.8)
            if curKDist <= 26 then
                local awayXZ = Vector3.new(curPos.X - kPos.X, 0, curPos.Z - kPos.Z)
                if awayXZ.Magnitude < 0.8 then
                    local backVec = -kHrp.CFrame.LookVector
                    awayXZ = Vector3.new(backVec.X, 0, backVec.Z)
                end
                if awayXZ.Magnitude >= 0.05 then
                    local evadeDir = awayXZ.Unit
                    local stepOut = math.clamp(22 - curKDist, 14, 19)
                    local evadeX = curPos.X + evadeDir.X * stepOut
                    local evadeZ = curPos.Z + evadeDir.Z * stepOut
                    local evadeFY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(evadeX, curPos.Y + 4, evadeZ, nil)) or localFloorY
                    local buriedY = math.min(curPos.Y, evadeFY - depth)
                    if (curPos.Y - buriedY) > 6.5 then buriedY = curPos.Y - 6.5 end
                    myHrp.Anchored = false
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                    myHrp.CFrame = CFrame.new(evadeX, buriedY, evadeZ)
                end
            elseif curPos.Y > (localFloorY - (depth - 1.5)) then
                local buriedY = math.max(curPos.Y - 5.5, localFloorY - depth)
                myHrp.Anchored = false
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                myHrp.CFrame = CFrame.new(curPos.X, buriedY, curPos.Z)
            end
        end
    end

    local function runInPlaceUndergroundFlee(myChar, myHrp, targetDist, isFleeValid)
        local standPos = myHrp.Position
        local standX, standZ = standPos.X, standPos.Z
        local floorY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(standX, standPos.Y + 4.5, standZ, nil)) or (standPos.Y - 3.0)
        fleeGroundY = floorY

        local sinkDepth = math.clamp(tonumber(vdESPState.autoFleeSinkDepth) or 12.0, 5.0, 16.0)
        local sinkSpeed = math.clamp(tonumber(vdESPState.autoFleeSinkSpeed) or 17.0, 5.0, 60.0)
        local targetY = floorY - sinkDepth
        local curY = myHrp.Position.Y

        fleeTransiting = true
        if vdESPState.setMovementBypass then vdESPState.setMovementBypass(myChar, true) end
        unlockFleeConstraints(myChar, myHrp, false)

        local lastStepAt = tick()
        while isFleeValid() and myChar == player.Character and myHrp.Parent do
            local hum = myChar:FindFirstChildOfClass("Humanoid")
            if not hum or hum.Health <= 0 or isCharacterKnocked(myChar) or isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                break
            end
            if vdESPState.autoFleeMode ~= "Underground In-Place (D12/S17)" then
                break
            end

            local kNow = getKiller and getKiller()
            local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart")
            local curKDist = kHrpNow and (myHrp.Position - kHrpNow.Position).Magnitude or math.huge
            if curKDist > (targetDist + 2) then
                break
            end

            local dt = RunService.Heartbeat:Wait()
            local nowTick = tick()
            local effDt = math.clamp(nowTick - lastStepAt, 0.008, 0.06)
            lastStepAt = nowTick

            if curY > targetY + 0.05 then
                curY = math.max(targetY, curY - (effDt * sinkSpeed))
            else
                curY = targetY
            end

            local targetHold = Vector3.new(standX, curY, standZ)
            vdESPState.autoFleeHoldPos = targetHold
            if vdESPState.setMovementBypass then vdESPState.setMovementBypass(myChar, true) end
            unlockFleeConstraints(myChar, myHrp, false)
            if not myHrp.Anchored then
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                myHrp.CFrame = CFrame.new(targetHold)
            end
        end

        -- Killer moved beyond safe distance (or flee stopped): smoothly ascend back up at sinkSpeed before resuming repair
        fleeTransiting = false
        vdESPState.autoFleeHoldPos = nil
        local surfaceY = floorY + 3.2
        if myHrp.Parent and myChar.Parent then
            local ascendTick = tick()
            local ascStart = tick()
            while (tick() - ascStart) < 2.2 and scriptRunning and myChar == player.Character and myHrp.Parent and myHrp.Position.Y < (surfaceY - 0.15) do
                if vdESPState.autoFleeEnabled then
                    local kCheck = getKiller and getKiller()
                    local kCheckHrp = kCheck and kCheck:FindFirstChild("HumanoidRootPart")
                    if kCheckHrp and (myHrp.Position - kCheckHrp.Position).Magnitude <= targetDist and isFleeValid() then
                        -- Killer turned back early -> immediately resume holding underground
                        fleeGroundY = nil
                        return true
                    end
                end
                local adt = RunService.Heartbeat:Wait()
                local nowA = tick()
                local effAdt = math.clamp(nowA - ascendTick, 0.008, 0.06)
                ascendTick = nowA
                curY = math.min(surfaceY, myHrp.Position.Y + (effAdt * sinkSpeed))
                if not myHrp.Anchored then
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                    myHrp.CFrame = CFrame.new(standX, curY, standZ)
                end
            end
            if not myHrp.Anchored and myHrp.Position.Y < (surfaceY - 0.3) then
                myHrp.CFrame = CFrame.new(standX, surfaceY, standZ)
            end
            unlockFleeConstraints(myChar, myHrp, true)
            if vdESPState.setMovementBypass then vdESPState.setMovementBypass(myChar, false) end
        end
        fleeGroundY = nil
        return true
    end

    local function runSurfaceSmartFlee(myChar, myHrp, targetDist, isFleeValid)
        local function castSolidRay(origin, dirVec, rp)
            local curOrigin = origin
            local remLen = dirVec.Magnitude
            if remLen < 0.05 then return nil end
            local unitDir = dirVec.Unit
            local traveled = 0
            for _ = 1, 3 do
                local hit = workspace:Raycast(curOrigin, unitDir * remLen, rp)
                if not hit or not hit.Instance then return nil end
                if hit.Instance.CanCollide and not hit.Instance:FindFirstAncestor("Lobby") then
                    return hit, traveled + hit.Distance
                end
                local adv = hit.Distance + 0.15
                if adv >= remLen then return nil end
                traveled = traveled + adv
                remLen = remLen - adv
                curOrigin = hit.Position + unitDir * 0.15
            end
            return nil
        end

        local rp = vdESPState.buildMapRayParams(myChar)
        -- Ensure starting cleanly on the surface with solid collisions enabled
        local curP = myHrp.Position
        local initFY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(curP.X, curP.Y + 8.0, curP.Z, myChar)
        if initFY and curP.Y < (initFY - 0.3) then
            myHrp.CFrame = CFrame.new(curP.X, initFY + 3.0, curP.Z)
        end
        vdESPState.autoFleeHoldPos = nil
        fleeGroundY = nil
        fleeTransiting = true
        unlockFleeConstraints(myChar, myHrp, true)
        pcall(function()
            myChar:SetAttribute("Sprinting", true)
            local remotes = getVDRemotes and getVDRemotes()
            if remotes and remotes.Chase and remotes.Chase:FindFirstChild("Runevent") then
                remotes.Chase.Runevent:FireServer(myChar, true)
            end
        end)

        local rays16 = {}
        for i = 0, 15 do
            local ang = i * (math.pi / 8)
            rays16[i + 1] = Vector3.new(math.cos(ang), 0, math.sin(ang))
        end

        local prevDir = nil
        local stuckAnchorPos = myHrp.Position
        local stuckCheckAt = tick()
        local blockedDir = nil
        local blockedUntil = 0
        local lastStepAt = tick()

        while isFleeValid() and myChar == player.Character and myHrp.Parent do
            local hum = myChar:FindFirstChildOfClass("Humanoid")
            if not hum or hum.Health <= 0 or isCharacterKnocked(myChar) or isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                break
            end
            if vdESPState.autoFleeMode ~= "Surface Smart Route" then
                break
            end

            local kNow = getKiller and getKiller()
            local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart")
            if not kHrpNow then break end

            local pos = myHrp.Position
            local kPos = kHrpNow.Position
            local curKDist = (pos - kPos).Magnitude
            if curKDist > (targetDist + 2) then
                break
            end

            if blockedDir and tick() >= blockedUntil then
                blockedDir = nil
            end
            if (tick() - stuckCheckAt) >= 0.40 then
                if Vector3.new(pos.X - stuckAnchorPos.X, 0, pos.Z - stuckAnchorPos.Z).Magnitude < 1.5 and prevDir then
                    blockedDir = prevDir
                    blockedUntil = tick() + 1.0
                end
                stuckAnchorPos = pos
                stuckCheckAt = tick()
            end

            local awayVec = Vector3.new(pos.X - kPos.X, 0, pos.Z - kPos.Z)
            local awayDir = (awayVec.Magnitude >= 0.2) and awayVec.Unit or Vector3.new(1, 0, 0)
            local probeLen = 20.0
            local clearArr = {}
            local validFloorArr = {}

            local upperOrigin = pos + Vector3.new(0, 0.5, 0)
            local lowerOrigin = pos + Vector3.new(0, -1.35, 0)
            for idx, d in ipairs(rays16) do
                local _, dU = castSolidRay(upperOrigin, d * probeLen, rp)
                local _, dL = castSolidRay(lowerOrigin, d * probeLen, rp)
                local fDist = math.min(dU or probeLen, dL or probeLen)
                clearArr[idx] = fDist
                local checkStep = math.min(fDist, 7.5)
                local fx = pos.X + d.X * checkStep
                local fz = pos.Z + d.Z * checkStep
                local fy = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(fx, pos.Y + 4.5, fz, myChar)
                validFloorArr[idx] = (fy ~= nil and math.abs((fy + 3.0) - pos.Y) <= 8.5)
            end

            local bestDir, bestScore = awayDir, -math.huge
            for idx, d in ipairs(rays16) do
                local fDist = clearArr[idx]
                local prevIdx = ((idx - 2) % 16) + 1
                local nextIdx = (idx % 16) + 1
                local corridorWidth = (clearArr[prevIdx] + fDist + clearArr[nextIdx]) / 3.0

                local futureStep = math.min(fDist, 12.0)
                local futPos = Vector3.new(pos.X + d.X * futureStep, pos.Y, pos.Z + d.Z * futureStep)
                local futKDist = (futPos - kPos).Magnitude

                local sc = (d:Dot(awayDir) * 85) + (math.min(fDist, 20.0) * 4.6) + (corridorWidth * 1.8) + ((futKDist - curKDist) * 4.0)
                if fDist < 3.4 then
                    sc = sc - 950
                elseif fDist < 6.5 then
                    sc = sc - (6.5 - fDist) * 55
                end
                if not validFloorArr[idx] then
                    sc = sc - 700
                end
                if curKDist < 38 and futKDist < curKDist then
                    sc = sc - 320
                end
                if prevDir then
                    sc = sc + (d:Dot(prevDir) * 24)
                end
                if blockedDir and d:Dot(blockedDir) > 0.35 then
                    sc = sc - (280 * d:Dot(blockedDir))
                end

                if sc > bestScore then
                    bestScore = sc
                    bestDir = d
                end
            end

            -- Smooth blend + WallSlide normal projection so doorways & generator edges slide seamlessly
            local moveDir = prevDir and (prevDir:Lerp(bestDir, 0.55).Unit) or bestDir
            local whHit, whDist = castSolidRay(lowerOrigin, moveDir * 3.0, rp)
            if not whHit then
                whHit, whDist = castSolidRay(upperOrigin, moveDir * 3.0, rp)
            end
            if whHit and (whDist or 3.0) < 2.5 then
                local nFlat = Vector3.new(whHit.Normal.X, 0, whHit.Normal.Z)
                if nFlat.Magnitude >= 0.05 then
                    nFlat = nFlat.Unit
                    local slid = moveDir - nFlat * moveDir:Dot(nFlat)
                    if slid.Magnitude >= 0.08 then
                        moveDir = slid.Unit
                    else
                        moveDir = Vector3.new(-nFlat.Z, 0, nFlat.X)
                    end
                end
            end
            prevDir = moveDir

            local nowT = tick()
            local effDt = math.clamp(nowT - lastStepAt, 0.012, 0.06)
            lastStepAt = nowT
            local surfSpeed = math.clamp(tonumber(vdESPState.autoFleeSurfaceSpeed) or 15.0, 8.0, 26.0)
            local stepLen = effDt * surfSpeed

            local nx = pos.X + moveDir.X * stepLen
            local nz = pos.Z + moveDir.Z * stepLen
            local checkAheadHit = castSolidRay(upperOrigin, moveDir * (stepLen + 1.1), rp)
            if checkAheadHit then
                -- Do not embed directly into wall surface
                nx, nz = pos.X, pos.Z
            end

            local stepFY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(nx, pos.Y + 4.5, nz, myChar)
            local ny = pos.Y
            if stepFY and math.abs((stepFY + 3.0) - pos.Y) <= 5.5 then
                ny = stepFY + 3.0
            end

            local nextP = Vector3.new(nx, ny, nz)
            if not myHrp.Anchored then
                hum.WalkSpeed = surfSpeed
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                myHrp.CFrame = CFrame.lookAt(nextP, nextP + Vector3.new(moveDir.X, 0, moveDir.Z))
            end

            local stepDelay = math.clamp((tonumber(vdESPState.autoFleeSurfaceDelayMs) or 30) / 1000, 0.016, 0.12)
            task.wait(stepDelay)
        end

        fleeTransiting = false
        pcall(function()
            if myChar and myChar.Parent then
                myChar:SetAttribute("Sprinting", false)
                local remotes = getVDRemotes and getVDRemotes()
                if remotes and remotes.Chase and remotes.Chase:FindFirstChild("Runevent") then
                    remotes.Chase.Runevent:FireServer(myChar, false)
                end
            end
            unlockFleeConstraints(myChar, myHrp, true)
        end)
        return true
    end

    local function startAutoFleeThread()
        stopAutoFleeEngine(false)
        fleePendingGlide = false
        vdESPState.autoFleeSession = (vdESPState.autoFleeSession or 0) + 1
        local mySession = vdESPState.autoFleeSession
        local function isFleeValid()
            if (vdESPState and vdESPState.isActualKiller and vdESPState.isActualKiller()) or autoCatchEnabled or autoCatchEXEnabled then
                return false
            end
            return vdESPState.autoFleeEnabled == true and mySession == vdESPState.autoFleeSession and scriptRunning
        end

        fleeSteppedConn = RunService.Stepped:Connect(function()
            if not isFleeValid() then
                if fleeSteppedConn then pcall(function() fleeSteppedConn:Disconnect() end) fleeSteppedConn = nil end
                return
            end
            pcall(function() enforceFleeUndergroundPos(0.25) end)
        end)

        -- Zero-latency per-frame danger detector (sleeps during Lobby/Map-Loading & throttles idle scans)
        local lastDangerScanAt = 0
        fleeHeartbeatConn = RunService.Heartbeat:Connect(function()
            if not isFleeValid() then
                if fleeHeartbeatConn then pcall(function() fleeHeartbeatConn:Disconnect() end) fleeHeartbeatConn = nil end
                return
            end
            if (vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded())
                or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()) then
                return
            end
            pcall(function()
                enforceFleeUndergroundPos(0.25)
                if fleePaused or fleeTransiting or vdESPState.autoFleeBlocking then return end
                local nowHb = tick()
                if (nowHb - lastDangerScanAt) < 0.04 then return end
                lastDangerScanAt = nowHb
                if isPlayerKiller and isPlayerKiller() then return end
                local myChar = player.Character
                local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
                local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                if not myChar or not myHrp or not hum or hum.Health <= 0 then return end
                if (isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, player))
                    or isCharacterHooked(myChar)
                    or isCharacterKnocked(myChar)
                    or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                    return
                end
                local killer = getKiller and getKiller()
                local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
                if not kHrp then return end

                local targetDist = vdESPState.autoFleeDistance or 100
                if (myHrp.Position - kHrp.Position).Magnitude <= targetDist then
                    buryLocallyOnDangerFrame(myChar, myHrp, kHrp)
                end
            end)
        end)

        -- (fleeSteppedConn + fleeHeartbeatConn already enforce underground lock without redundant 3rd spin loop)

        -- Background cache & anti-rollback smooth underground glide manager
        task.spawn(function()
            local lastFleeAt = 0
            local stayUndergroundUntil = 0
            local fleeFailCount = 0

            while isFleeValid() do
                local ok = pcall(function()
                    if isPlayerKiller and isPlayerKiller() then
                        vdESPState.autoFleeBlocking = false
                        vdESPState.autoFleeHoldPos = nil
                        fleePendingGlide = false
                        fleeGroundY = nil
                        fleeFailCount = 0
                        task.wait(0.25)
                        return
                    end

                    local myChar = player.Character
                    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if not myChar or not myHrp or not hum or hum.Health <= 0 then
                        vdESPState.autoFleeBlocking = false
                        vdESPState.autoFleeHoldPos = nil
                        fleePendingGlide = false
                        fleeGroundY = nil
                        fleeFailCount = 0
                        task.wait(0.15)
                        return
                    end

                    if cachedCharRef ~= myChar then
                        cachedCharRef = myChar
                        cachedSafeNodes = {}
                        cachedGenFloors = setmetatable({}, { __mode = "k" })
                    end

                    if (isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, player))
                        or (vdESPState and vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro())
                        or (vdESPState and vdESPState.isActualKiller and vdESPState.isActualKiller())
                        or autoCatchEnabled or autoCatchEXEnabled
                        or isCharacterHooked(myChar)
                        or isCharacterKnocked(myChar)
                        or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                        vdESPState.autoFleeBlocking = false
                        vdESPState.autoFleeHoldPos = nil
                        fleePendingGlide = false
                        fleeGroundY = nil
                        fleeFailCount = 0
                        task.wait(0.25)
                        return
                    end

                    if (#cachedSafeNodes == 0 or (tick() - lastCacheRefreshAt) >= 2.0) and not vdESPState.autoFleeBlocking then
                        refreshSafeNodeCache(myHrp.Position)
                    end

                    local killer = getKiller and getKiller()
                    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
                    if not kHrp then
                        vdESPState.autoFleeBlocking = false
                        fleePendingGlide = false
                        if vdESPState.autoFleeHoldPos then
                            local holdGY = fleeGroundY
                            vdESPState.autoFleeHoldPos = nil
                            fleeGroundY = nil
                            if holdGY and myHrp.Position.Y < (holdGY - 0.5) and not ghostEXHoldPos and not vdESPState.rescueEXHoldPos and not vdESPState.autoLeverEXHoldPos then
                                myHrp.CFrame = CFrame.new(myHrp.Position.X, holdGY + 3.2, myHrp.Position.Z)
                                unlockFleeConstraints(myChar, myHrp, true)
                                if vdESPState.setMovementBypass then vdESPState.setMovementBypass(myChar, false) end
                            end
                        end
                        task.wait(0.10)
                        return
                    end

                    local targetDist = vdESPState.autoFleeDistance or 100
                    local curDist = (myHrp.Position - kHrp.Position).Magnitude

                    if curDist <= targetDist then
                        vdESPState.autoFleeBlocking = true
                        vdESPState.autoFleePauseUntil = tick() + 1.5
                        ghostEXHoldPos = nil

                        local activeMode = vdESPState.autoFleeMode or "Underground In-Place (D12/S17)"
                        if activeMode == "Underground In-Place (D12/S17)" then
                            waitRepairUnlock(myChar, myHrp)
                            if isFleeValid() and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                                runInPlaceUndergroundFlee(myChar, myHrp, targetDist, isFleeValid)
                            end
                            fleePendingGlide = false
                            lastFleeAt = tick()
                            vdESPState.autoFleeBlocking = false
                            return
                        elseif activeMode == "Surface Smart Route" then
                            waitRepairUnlock(myChar, myHrp)
                            if isFleeValid() and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                                runSurfaceSmartFlee(myChar, myHrp, targetDist, isFleeValid)
                            end
                            fleePendingGlide = false
                            lastFleeAt = tick()
                            vdESPState.autoFleeBlocking = false
                            return
                        end

                        local now = tick()
                        local holdPos = vdESPState.autoFleeHoldPos
                        local drifted = (not holdPos) or ((myHrp.Position - holdPos).Magnitude > 6.5)

                        local shouldMove = fleePendingGlide or drifted
                        if not shouldMove and (curDist <= 42 or (now - lastFleeAt) >= 0.50) then
                            local candPos, candDist = pickFastUndergroundTarget(myChar, myHrp.Position, kHrp.Position, targetDist)
                            if candPos and ((curDist <= 42 and candDist > (curDist + 8)) or (candDist > (curDist + 16) and (holdPos - candPos).Magnitude > 14)) then
                                shouldMove = true
                            end
                        end

                        if shouldMove then
                            local exitedRepair = cancelActiveRepairImmediately(myChar, true)
                            if exitedRepair then
                                -- Give server 0.09s to clear RepairEvent / doing-action lock before teleporting
                                task.wait(0.09)
                                cancelActiveRepairImmediately(myChar, true)
                            end
                            if not isFleeValid() or isCharacterKnocked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                                return
                            end

                            local kNow = getKiller and getKiller()
                            local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart") or kHrp
                            local undergroundPos, safeKDist, floorY = pickFastUndergroundTarget(myChar, myHrp.Position, kHrpNow.Position, targetDist)
                            if not undergroundPos then
                                fleeFailCount = fleeFailCount + 1
                            else
                                fleePendingGlide = false
                                fleeTransiting = true
                                vdESPState.autoFleeHoldPos = nil
                                local landed, finalTargetPos = true, undergroundPos
                                local lastRerouteAt = tick()
                                if vdESPState.microTransitTo then
                                    landed, finalTargetPos = vdESPState.microTransitTo(myChar, myHrp, undergroundPos, function()
                                        return isFleeValid() and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
                                    end, true, 6.5, function(curP, activeTgt)
                                        local kLive = getKiller and getKiller()
                                        local kLiveHrp = kLive and kLive:FindFirstChild("HumanoidRootPart")
                                        if not kLiveHrp then return nil, nil end
                                        local lkPos = kLiveHrp.Position
                                        local newTarget = nil
                                        if (tick() - lastRerouteAt) >= 0.45 then
                                            local tgtKDist = (activeTgt - lkPos).Magnitude
                                            local curSc, _, curClearance = vdESPState.scoreEscapeRoute(curP, activeTgt, lkPos, targetDist)
                                            if tgtKDist < (targetDist * 0.85) or (curClearance < 30 and (activeTgt - curP).Magnitude > 42) then
                                                local altPos, altDist, altFY = pickFastUndergroundTarget(myChar, curP, lkPos, targetDist)
                                                if altPos and (altPos - activeTgt).Magnitude > 14 then
                                                    local altSc = vdESPState.scoreEscapeRoute(curP, altPos, lkPos, targetDist)
                                                    if altSc > (curSc + 45) then
                                                        lastRerouteAt = tick()
                                                        floorY = altFY or floorY
                                                        newTarget = altPos
                                                    end
                                                end
                                            end
                                        end
                                        return lkPos, newTarget
                                    end)
                                end
                                fleeTransiting = false

                                if not isFleeValid() or isCharacterKnocked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
                                    return
                                end

                                finalTargetPos = finalTargetPos or undergroundPos
                                local kAfter = getKiller and getKiller()
                                local kAfterHrp = kAfter and kAfter:FindFirstChild("HumanoidRootPart")
                                local kAfterDist = kAfterHrp and (myHrp.Position - kAfterHrp.Position).Magnitude or 0
                                local escapedSafely = (landed and (myHrp.Position - finalTargetPos).Magnitude <= 8.5)
                                    or (kAfterDist >= (targetDist + 4) and not myHrp.Anchored)
                                if myHrp.Parent and escapedSafely then
                                    local landedPos = ((myHrp.Position - finalTargetPos).Magnitude <= 8.5) and finalTargetPos or myHrp.Position
                                    local curLandedFY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(landedPos.X, landedPos.Y + 6.5, landedPos.Z, nil)) or floorY
                                    fleeGroundY = curLandedFY
                                    vdESPState.autoFleeHoldPos = landedPos
                                    fleeFailCount = 0
                                    lastFleeAt = tick()
                                    stayUndergroundUntil = tick() + 0.30
                                    vdESPState.autoFleePauseUntil = tick() + 0.8
                                else
                                    fleeFailCount = fleeFailCount + 1
                                    vdESPState.autoFleeHoldPos = nil
                                    fleeGroundY = nil
                                    if fleeFailCount >= 2 then
                                        fleePaused = true
                                        -- Safely lift above local floor if partially buried before restoring collisions (prevents void falls!)
                                        local curP = myHrp.Position
                                        local curFY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(curP.X, curP.Y + 6.5, curP.Z, nil)
                                        if curFY and curP.Y < (curFY - 0.5) then
                                            myHrp.CFrame = CFrame.new(curP.X, curFY + 3.2, curP.Z)
                                        end
                                        unlockFleeConstraints(myChar, myHrp, true)
                                        if vdESPState.setMovementBypass then vdESPState.setMovementBypass(myChar, false) end
                                        local pauseEnd = tick() + 2.0
                                        while tick() < pauseEnd and isFleeValid() and not isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) do
                                            task.wait(0.05)
                                        end
                                        fleeFailCount = 0
                                        fleePaused = false
                                        lastFleeAt = tick()
                                    else
                                        -- Keep CanCollide = false and retry glide calmly without triggering 60s lock
                                        unlockFleeConstraints(myChar, myHrp, false)
                                        task.wait(0.08)
                                    end
                                end
                            end
                        end
                    elseif curDist > (targetDist + 2) then
                        fleePendingGlide = false
                        if tick() >= stayUndergroundUntil then
                            vdESPState.autoFleeBlocking = false
                            if vdESPState.autoFleeHoldPos ~= nil then
                                -- Hold underground briefly so Repair EX / Lever EX / Rescue EX can take over seamlessly
                                local handoffWait = tick() + 0.25
                                local handedOff = false
                                while tick() < handoffWait and isFleeValid() do
                                    local kNow = getKiller and getKiller()
                                    local kHrpNow = kNow and kNow:FindFirstChild("HumanoidRootPart")
                                    if kHrpNow and (myHrp.Position - kHrpNow.Position).Magnitude <= targetDist then
                                        vdESPState.autoFleeBlocking = true
                                        return
                                    end
                                    if ghostEXHoldPos ~= nil or vdESPState.rescueEXHoldPos ~= nil or vdESPState.autoLeverEXHoldPos ~= nil or vdESPState.fleeKnockHoldPos ~= nil then
                                        handedOff = true
                                        break
                                    end
                                    task.wait(0.03)
                                end
                                local savedGY = fleeGroundY
                                vdESPState.autoFleeHoldPos = nil
                                fleeGroundY = nil
                                if not handedOff then
                                    if savedGY and myHrp.Position.Y < (savedGY - 0.5) then
                                        myHrp.CFrame = CFrame.new(myHrp.Position.X, savedGY + 3.2, myHrp.Position.Z)
                                    end
                                    unlockFleeConstraints(myChar, myHrp, true)
                                    if vdESPState.setMovementBypass then
                                        vdESPState.setMovementBypass(myChar, false)
                                    end
                                    if unlockCameraAndMovement then
                                        pcall(unlockCameraAndMovement)
                                    end
                                end
                            end
                        end
                    end
                end)
                task.wait(ok and 0.015 or 0.05)
            end
            stopAutoFleeEngine(true)
        end)
    end

    vdESPState.autoFleeToggle = V_SurvivorEXSection:Toggle({
        Title = "Auto Flee EX",
        Description = "Flees underground whenever Killer is within range (100 studs default, 2s reset after 2 fails)",
        Default = false,
        Callback = function(v)
            vdESPState.autoFleeEnabled = v
            if v then
                startAutoFleeThread()
            else
                vdESPState.autoFleeSession = (vdESPState.autoFleeSession or 0) + 1
                stopAutoFleeEngine(true)
            end
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Auto Flee Distance",
        Description = "Trigger distance in studs to automatically flee from Killer (1 - 300 studs, default 100)",
        Step = 1,
        Value = {
            Min = 1,
            Max = 300,
            Default = 100,
        },
        Callback = function(val)
            vdESPState.autoFleeDistance = tonumber(val) or 100
        end
    })

    V_SurvivorEXSection:Dropdown({
        Title = "Auto Flee Mode",
        Description = "Underground In-Place (D12/S17), Surface Smart Route (Wall Avoid S15/30ms), or Underground Map Transit",
        Values = {
            "Underground In-Place (D12/S17)",
            "Surface Smart Route",
            "Underground Map Transit"
        },
        Value = "Underground In-Place (D12/S17)",
        Callback = function(v)
            vdESPState.autoFleeMode = v
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Auto Flee In-Place Depth",
        Description = "Underground depth in studs for In-Place Auto Flee (5 - 16, default 12)",
        Step = 0.5,
        Value = { Min = 5, Max = 16, Default = 12 },
        Callback = function(val)
            vdESPState.autoFleeSinkDepth = tonumber(val) or 12.0
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Auto Flee In-Place Speed",
        Description = "Descent/ascent speed in studs/sec for In-Place Auto Flee (5 - 60, default 17)",
        Step = 1,
        Value = { Min = 5, Max = 60, Default = 17 },
        Callback = function(val)
            vdESPState.autoFleeSinkSpeed = tonumber(val) or 17.0
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Auto Flee Surface Speed",
        Description = "Smooth surface flee speed in studs/sec with surround wall avoidance (8 - 26, default 15)",
        Step = 1,
        Value = { Min = 8, Max = 26, Default = 15 },
        Callback = function(val)
            vdESPState.autoFleeSurfaceSpeed = tonumber(val) or 15.0
        end
    })
end)

-- ============================================================
-- FLEE KNOCK EX (FLEE FAR FROM KILLER ON KNOCKDOWN + SELF RESCUE)
-- ============================================================
pcall(function()
    local CollectionService = game:GetService("CollectionService")
    local fleeKnockSteppedConn = nil
    local fleeKnockHeartbeatConn = nil
    local fleeKnockTransiting = false
    local fleeKnockPaused = false
    local fleeKnockGroundY = nil

    local function unlockFleeKnockMotion(myChar, myHrp, restoreCollision)
        pcall(function()
            if myHrp then
                if myHrp.Anchored then myHrp.Anchored = false end
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                pcall(function() CollectionService:RemoveTag(myHrp, "doing action") end)
            end
            if myChar then
                if myChar:GetAttribute("isRepairing") == true then myChar:SetAttribute("isRepairing", false) end
                if myChar:GetAttribute("isUnhooking") == true then myChar:SetAttribute("isUnhooking", false) end
                if myChar:GetAttribute("isExiting") == true then myChar:SetAttribute("isExiting", false) end
                if myChar:GetAttribute("Rooted") == true then myChar:SetAttribute("Rooted", false) end
                if myChar:GetAttribute("Immobile") == true then myChar:SetAttribute("Immobile", false) end
                if myChar:GetAttribute("AC_ServerAnchor") ~= nil then myChar:SetAttribute("AC_ServerAnchor", nil) end
                pcall(function() CollectionService:RemoveTag(myChar, "doing action") end)
                for _, part in ipairs(myChar:GetDescendants()) do
                    if part:IsA("BasePart") then
                        if restoreCollision ~= false then
                            if part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" then
                                part.CanCollide = true
                            end
                        elseif part.CanCollide then
                            part.CanCollide = false
                        end
                    end
                end
            end
        end)
    end

    local function enforceFleeKnockUndergroundPos(tol)
        if not vdESPState.fleeKnockEXEnabled or fleeKnockTransiting or fleeKnockPaused then return false end
        local holdPos = vdESPState.fleeKnockHoldPos
        if not holdPos then return false end
        local myChar = player.Character
        local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if not myChar or not myHrp or not hum then return false end
        if isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
            return false
        end
        if not (isCharacterKnocked and isCharacterKnocked(myChar)) then
            return false
        end

        if vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, true)
        end
        if myHrp.CanCollide or myHrp.Anchored then
            unlockFleeKnockMotion(myChar, myHrp, false)
        end
        if (myHrp.Position - holdPos).Magnitude > (tol or 0.25) or myHrp.Anchored then
            myHrp.Anchored = false
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            myHrp.CFrame = CFrame.new(holdPos)
            return false
        end
        myHrp.AssemblyLinearVelocity = Vector3.zero
        myHrp.AssemblyAngularVelocity = Vector3.zero
        return true
    end

    local function releaseFleeKnockUnderground(restoreSurface)
        local holdGY = fleeKnockGroundY
        local wasHolding = vdESPState.fleeKnockHoldPos ~= nil
        vdESPState.fleeKnockHoldPos = nil
        fleeKnockGroundY = nil
        fleeKnockTransiting = false
        fleeKnockPaused = false
        if not wasHolding then return end
        pcall(function()
            local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            local captured = myChar and ((vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) or isCharacterHooked(myChar))
            local otherHolding = ghostEXHoldPos ~= nil
                or vdESPState.autoFleeHoldPos ~= nil
                or vdESPState.rescueEXHoldPos ~= nil
                or vdESPState.autoLeverEXHoldPos ~= nil
            if myChar and myHrp and not captured and not otherHolding then
                if restoreSurface and holdGY and myHrp.Position.Y < (holdGY - 0.5) then
                    myHrp.CFrame = CFrame.new(myHrp.Position.X, holdGY + 3.2, myHrp.Position.Z)
                end
                unlockFleeKnockMotion(myChar, myHrp, true)
                if vdESPState.setMovementBypass then
                    vdESPState.setMovementBypass(myChar, false)
                end
            end
        end)
    end

    local function stopFleeKnockEngine(restoreSurface)
        vdESPState.fleeKnockEXBlocking = false
        if fleeKnockSteppedConn then pcall(function() fleeKnockSteppedConn:Disconnect() end) fleeKnockSteppedConn = nil end
        if fleeKnockHeartbeatConn then pcall(function() fleeKnockHeartbeatConn:Disconnect() end) fleeKnockHeartbeatConn = nil end
        releaseFleeKnockUnderground(restoreSurface)
    end

    local function fleeFarUndergroundNow(myChar, myHrp, kHrp, minCooldown, lastFleeAt, requireImprovement, isSessionValid)
        if not myChar or not myHrp or not kHrp or not vdESPState.findFurthestSafeGround then
            return "skip", lastFleeAt
        end
        local now = tick()
        if (now - lastFleeAt) < (minCooldown or 0.4) then
            return "skip", lastFleeAt
        end

        local curDist = (myHrp.Position - kHrp.Position).Magnitude
        local farPos, farDist = vdESPState.findFurthestSafeGround(myChar, myHrp.Position, kHrp.Position)
        if not farPos then
            return "fail", lastFleeAt
        end
        if requireImprovement and farDist <= (curDist + 12) then
            return "skip", lastFleeAt
        end

        local floorY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(farPos.X, farPos.Y, farPos.Z, nil)) or (farPos.Y - 3.0)
        local depth = math.clamp(math.max(7.0, 5.2), 5.2, 9.5)
        local undergroundFarPos = Vector3.new(farPos.X, floorY - depth, farPos.Z)

        fleeKnockTransiting = true
        vdESPState.fleeKnockHoldPos = nil
        unlockFleeKnockMotion(myChar, myHrp, false)
        local arrived, finalFarPos = true, undergroundFarPos
        if vdESPState.microTransitTo then
            arrived, finalFarPos = vdESPState.microTransitTo(myChar, myHrp, undergroundFarPos, function()
                return isSessionValid()
                    and not isCharacterHooked(myChar)
                    and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
            end, true, 6.5, function()
                local kLive = getKiller and getKiller()
                local kLiveHrp = kLive and kLive:FindFirstChild("HumanoidRootPart")
                return kLiveHrp and kLiveHrp.Position or nil, nil
            end)
        else
            myHrp.CFrame = CFrame.new(undergroundFarPos)
        end

        if not isSessionValid() or isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then
            fleeKnockTransiting = false
            return "skip", now
        end

        finalFarPos = finalFarPos or undergroundFarPos
        fleeKnockGroundY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(finalFarPos.X, finalFarPos.Y + 12, finalFarPos.Z, nil)) or floorY
        vdESPState.fleeKnockHoldPos = finalFarPos
        fleeKnockTransiting = false

        local settleEnd = tick() + 0.06
        while tick() < settleEnd and isSessionValid() do
            enforceFleeKnockUndergroundPos(0.25)
            task.wait(0.0001)
        end

        if arrived and myHrp.Parent and (myHrp.Position - finalFarPos).Magnitude <= 7.5 then
            return "ok", tick()
        end

        vdESPState.fleeKnockHoldPos = nil
        fleeKnockGroundY = nil
        unlockFleeKnockMotion(myChar, myHrp, true)
        if vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, false)
        end
        return "fail", tick()
    end

    local function startFleeKnockEXThread()
        stopFleeKnockEngine(false)
        vdESPState.fleeKnockEXSession = (vdESPState.fleeKnockEXSession or 0) + 1
        local mySession = vdESPState.fleeKnockEXSession
        local function isSessionValid()
            if (vdESPState and vdESPState.isActualKiller and vdESPState.isActualKiller()) or autoCatchEnabled or autoCatchEXEnabled then
                return false
            end
            return vdESPState.fleeKnockEXEnabled == true and mySession == vdESPState.fleeKnockEXSession and scriptRunning
        end

        fleeKnockSteppedConn = RunService.Stepped:Connect(function()
            if not isSessionValid() then
                if fleeKnockSteppedConn then pcall(function() fleeKnockSteppedConn:Disconnect() end) fleeKnockSteppedConn = nil end
                return
            end
            pcall(function() enforceFleeKnockUndergroundPos(0.25) end)
        end)

        fleeKnockHeartbeatConn = RunService.Heartbeat:Connect(function()
            if not isSessionValid() then
                if fleeKnockHeartbeatConn then pcall(function() fleeKnockHeartbeatConn:Disconnect() end) fleeKnockHeartbeatConn = nil end
                return
            end
            pcall(function() enforceFleeKnockUndergroundPos(0.25) end)
        end)

        task.spawn(function()
            local healGuid = nil
            local wasSelfHealing = false
            local fledThisKnock = false
            local lastFleeAt = 0
            local lastHealPulse = 0
            local knockTeleportFails = 0

            local function stopSelfHealState(myChar, remotes)
                if not wasSelfHealing then return end
                wasSelfHealing = false
                pcall(function()
                    if myChar and myChar.Parent then
                        myChar:SetAttribute("isHealing", false)
                        local hrp = myChar:FindFirstChild("HumanoidRootPart")
                        if remotes and remotes.Healing then
                            if remotes.Healing:FindFirstChild("HealEvent") then
                                if hrp then
                                    remotes.Healing.HealEvent:FireServer(hrp, false, healGuid or HttpService:GenerateGUID(false), myChar)
                                end
                                remotes.Healing.HealEvent:FireServer(myChar, false, healGuid or HttpService:GenerateGUID(false), myChar)
                            end
                            if remotes.Healing:FindFirstChild("Reset") then
                                remotes.Healing.Reset:FireServer(myChar)
                            end
                        end
                    end
                end)
                healGuid = nil
            end

            while isSessionValid() do
                local ok = pcall(function()
                    if isPlayerKiller and isPlayerKiller() then
                        vdESPState.fleeKnockEXBlocking = false
                        releaseFleeKnockUnderground(true)
                        task.wait(0.3)
                        return
                    end

                    local myChar = player.Character
                    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if not myChar or not myHrp or not hum then
                        vdESPState.fleeKnockEXBlocking = false
                        vdESPState.fleeKnockHoldPos = nil
                        fleeKnockGroundY = nil
                        wasSelfHealing = false
                        fledThisKnock = false
                        knockTeleportFails = 0
                        healGuid = nil
                        task.wait(0.2)
                        return
                    end

                    if (isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, player))
                        or (vdESPState and vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()) then
                        vdESPState.fleeKnockEXBlocking = false
                        releaseFleeKnockUnderground(false)
                        wasSelfHealing = false
                        fledThisKnock = false
                        knockTeleportFails = 0
                        task.wait(0.25)
                        return
                    end

                    local remotes = getVDRemotes and getVDRemotes()
                    local captured = (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
                        or (isCharacterHooked and isCharacterHooked(myChar))
                        or myChar:GetAttribute("IsCarried") == true
                        or myChar:GetAttribute("BeingCarried") == true

                    if captured then
                        -- Chained, hooked, or carried by Killer: DO NOT try to self-unhook or escape; wait for teammates to rescue
                        vdESPState.fleeKnockEXBlocking = true
                        ghostEXHoldPos = nil
                        vdESPState.autoFleeHoldPos = nil
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        vdESPState.autoLeverEXHoldPos = nil
                        vdESPState.autoLeverEXWantsPriority = false
                        vdESPState.fleeKnockHoldPos = nil
                        fleeKnockGroundY = nil
                        fledThisKnock = false
                        knockTeleportFails = 0
                        stopSelfHealState(myChar, remotes)
                        task.wait(0.15)
                        return
                    end

                    local knocked = isCharacterKnocked and isCharacterKnocked(myChar) and (hum.Health >= 0)
                    local killer = getKiller and getKiller()
                    local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")

                    if knocked then
                        vdESPState.fleeKnockEXBlocking = true
                        ghostEXHoldPos = nil
                        vdESPState.autoFleeHoldPos = nil
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        vdESPState.autoLeverEXHoldPos = nil
                        vdESPState.autoLeverEXWantsPriority = false

                        -- 1. Flee underground far away from Killer on knockdown (and re-flee underground if Killer closes within safe range)
                        if kHrp then
                            local curDist = (myHrp.Position - kHrp.Position).Magnitude
                            local safeKnockDist = math.max(vdESPState.autoFleeDistance or 100, 65)
                            local lostUnderground = vdESPState.fleeKnockHoldPos == nil or (myHrp.Position - vdESPState.fleeKnockHoldPos).Magnitude > 6.5
                            if (not fledThisKnock) or curDist <= safeKnockDist or lostUnderground then
                                local cooldown = fledThisKnock and ((curDist <= 40) and 0.4 or 0.9) or 0.1
                                local status, newTime = fleeFarUndergroundNow(myChar, myHrp, kHrp, cooldown, lastFleeAt, fledThisKnock and not lostUnderground, isSessionValid)
                                if status == "ok" then
                                    lastFleeAt = newTime
                                    fledThisKnock = true
                                    knockTeleportFails = 0
                                elseif status == "fail" then
                                    lastFleeAt = newTime
                                    knockTeleportFails = knockTeleportFails + 1
                                    if knockTeleportFails >= 2 then
                                        fleeKnockPaused = true
                                        local pauseEnd = tick() + 2.0
                                        while tick() < pauseEnd and isSessionValid() and isCharacterKnocked(myChar) and not (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) do
                                            task.wait(0.05)
                                        end
                                        knockTeleportFails = 0
                                        fleeKnockPaused = false
                                    end
                                end
                            end
                        end

                        -- 2. Self-Rescue: self-heal / recover while knocked down underground
                        if (tick() - lastHealPulse) >= 0.65 then
                            lastHealPulse = tick()
                            healGuid = healGuid or HttpService:GenerateGUID(false)
                            wasSelfHealing = true
                            lastCapturedHealRequestId = healGuid
                            pcall(function()
                                myChar:SetAttribute("isHealing", true)
                                CollectionService:RemoveTag(myHrp, "doing action")
                                CollectionService:RemoveTag(myChar, "doing action")
                            end)

                            if remotes and remotes.Healing then
                                if remotes.Healing:FindFirstChild("HealEvent") then
                                    pcall(function()
                                        remotes.Healing.HealEvent:FireServer(myHrp, true, healGuid, myChar)
                                        remotes.Healing.HealEvent:FireServer(myChar, true, healGuid, myChar)
                                    end)
                                end
                                if remotes.Healing:FindFirstChild("SkillCheckResultEvent") then
                                    pcall(function()
                                        remotes.Healing.SkillCheckResultEvent:FireServer("success", 1, myChar, healGuid, myChar)
                                    end)
                                end
                            end

                            if typeof(fireproximityprompt) == "function" then
                                pcall(function()
                                    for _, desc in ipairs(myChar:GetDescendants()) do
                                        if desc:IsA("ProximityPrompt") and desc.Enabled then
                                            pcall(fireproximityprompt, desc)
                                        end
                                    end
                                end)
                            end
                        end
                    else
                        -- Recovered cleanly (only surface once, handing off if another EX claims underground)
                        stopSelfHealState(myChar, remotes)
                        fledThisKnock = false
                        knockTeleportFails = 0
                        releaseFleeKnockUnderground(true)
                        vdESPState.fleeKnockEXBlocking = false
                    end
                end)
                task.wait(ok and 0.05 or 0.15)
            end

            stopFleeKnockEngine(true)
        end)
    end

    vdESPState.fleeKnockEXToggle = V_SurvivorEXSection:Toggle({
        Title = "Flee Knock EX",
        Description = "Flees underground on knockdown & self-heals (waits passively if hooked or chained)",
        Default = false,
        Callback = function(v)
            vdESPState.fleeKnockEXEnabled = v
            if v then
                startFleeKnockEXThread()
            else
                vdESPState.fleeKnockEXSession = (vdESPState.fleeKnockEXSession or 0) + 1
                stopFleeKnockEngine(true)
                pcall(function()
                    local myChar = player.Character
                    local remotes = getVDRemotes and getVDRemotes()
                    if myChar then
                        myChar:SetAttribute("isHealing", false)
                        if remotes and remotes.Healing and remotes.Healing:FindFirstChild("Reset") then
                            remotes.Healing.Reset:FireServer(myChar)
                        end
                    end
                end)
            end
        end
    })
end)

-- ============================================================
-- 8. AUTO SAVE SURVIVOR & RESCUE TEAM ENGINE
-- ============================================================
autoSaveEnabled = false
do
local rescueTravelMode = "Safe Teleport"
local selectedHookedTeammateLabel = nil
local rescueDropdownRef = nil

-- Helper to list all currently hooked teammates
local function getHookedTeammatesList()
    local list = {}
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and isCharacterHooked(plr.Character) then
            local label = string.format("🪝 %s (@%s)", plr.DisplayName or plr.Name, plr.Name)
            table.insert(list, {
                label = label,
                player = plr,
                character = plr.Character,
                name = plr.Name
            })
        end
    end
    return list
end

local function getHookedTeammateLabels()
    local list = getHookedTeammatesList()
    local labels = {}
    for _, item in ipairs(list) do
        table.insert(labels, item.label)
    end
    if #labels == 0 then
        table.insert(labels, "No Hooked Teammates")
    end
    return labels
end

-- Core function to travel to and unhook a specific hooked teammate
local function executeTeammateUnhook(targetChar, targetPlrName)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp or not targetChar then return false end

    local targetHrp = targetChar:FindFirstChild("HumanoidRootPart")
    if not targetHrp then return false end

    local unhookPt = findUnhookPointForTeammate(targetChar)
    local travelDest = unhookPt or targetHrp

    WindUI:Notify({
        Title = "🪝 Rescuing Teammate",
        Content = string.format("Traveling to %s via %s...", targetPlrName or targetChar.Name, rescueTravelMode),
        Duration = 2.5
    })

    -- Travel using user's chosen Rescue Travel Mode (Instant Teleport, Safe Teleport, or Run Normally)
    local arrived = travelToPoint(travelDest, 4.8, function()
        return isCharacterHooked(targetChar) and scriptRunning
    end, true, 12, rescueTravelMode)

    local finalDist = (myHrp.Position - travelDest.Position).Magnitude
    if finalDist <= 7.5 and isCharacterHooked(targetChar) then
        local remotes = getVDRemotes()
        if remotes.Carry and remotes.Carry:FindFirstChild("UnHookEvent") then
            local CS = game:GetService("CollectionService")
            pcall(function() CS:RemoveTag(myHrp, "doing action") end)
            pcall(function() CS:RemoveTag(myChar, "doing action") end)
            pcall(function()
                myChar:SetAttribute("isUnhooking", true)
                remotes.Carry.UnHookEvent:FireServer(targetChar, myChar)
                if unhookPt and unhookPt ~= targetHrp then
                    remotes.Carry.UnHookEvent:FireServer(unhookPt, myChar)
                end
            end)

            local heldPrompts = {}
            pcall(function()
                local seen = {}
                local function addPrompt(prompt)
                    if prompt and prompt:IsA("ProximityPrompt") and not seen[prompt] and not prompt:IsDescendantOf(myChar) then
                        seen[prompt] = true
                        local origDist = prompt.MaxActivationDistance
                        local origLOS = prompt.RequiresLineOfSight
                        pcall(function()
                            prompt.Enabled = true
                            prompt.RequiresLineOfSight = false
                            if prompt.MaxActivationDistance < 25 then prompt.MaxActivationDistance = 25 end
                        end)
                        pcall(function() prompt:InputHoldBegin() end)
                        if typeof(fireproximityprompt) == "function" then
                            pcall(fireproximityprompt, prompt)
                        end
                        table.insert(heldPrompts, { prompt = prompt, origDist = origDist, origLOS = origLOS })
                    end
                end
                for _, d in ipairs(targetChar:GetDescendants()) do
                    if d:IsA("ProximityPrompt") then addPrompt(d) end
                end
                if unhookPt and unhookPt.Parent then
                    local hookModel = unhookPt:FindFirstAncestorOfClass("Model")
                    local root = (hookModel and hookModel ~= workspace and hookModel ~= targetChar) and hookModel or unhookPt.Parent
                    for _, d in ipairs(root:GetDescendants()) do
                        if d:IsA("ProximityPrompt") then addPrompt(d) end
                    end
                end
            end)

            local rescueTimeout = tick() + 2.4
            while isCharacterHooked(targetChar) and tick() < rescueTimeout and scriptRunning do
                task.wait(0.1)
            end

            for _, item in ipairs(heldPrompts) do
                pcall(function() item.prompt:InputHoldEnd() end)
                pcall(function()
                    item.prompt.MaxActivationDistance = item.origDist
                    item.prompt.RequiresLineOfSight = item.origLOS
                end)
            end
            pcall(function() myChar:SetAttribute("isUnhooking", false) end)

            if not isCharacterHooked(targetChar) then
                WindUI:Notify({ Title = "🎉 Teammate Rescued!", Content = string.format("Successfully unhooked %s!", targetPlrName or targetChar.Name), Duration = 3 })
                return true
            end
        end
    end
    return false
end

-- Dropdown to choose travel mode specifically for rescuing
V_RescueSection:Dropdown({
    Title = "Rescue Travel Mode",
    Description = "Method used to reach hooked and knocked teammates (Instant, Safe, or Normal Run)",
    Values = { "Safe Teleport", "Run Normally", "Instant Teleport" },
    Value = "Safe Teleport",
    Callback = function(v)
        rescueTravelMode = v
    end
})

-- Dynamic dropdown of hooked teammates
do
    local initialHookedLabels = getHookedTeammateLabels()
    rescueDropdownRef = V_RescueSection:Dropdown({
        Title = "Select Hooked Teammate",
        Description = "Choose a specific hooked teammate to rescue",
        Values = initialHookedLabels,
        Value = initialHookedLabels[1],
        Callback = function(v)
            selectedHookedTeammateLabel = v
        end
    })
end

V_RescueSection:Button({
    Title = "🔄 Refresh Hooked List",
    Description = "Scans match and updates hooked teammate dropdown",
    Callback = function()
        local newLabels = getHookedTeammateLabels()
        pcall(function()
            if rescueDropdownRef and rescueDropdownRef.SetValues then
                rescueDropdownRef:SetValues(newLabels)
            elseif rescueDropdownRef and rescueDropdownRef.Refresh then
                rescueDropdownRef:Refresh(newLabels)
            end
        end)
        local count = (newLabels[1] == "No Hooked Teammates") and 0 or #newLabels
        WindUI:Notify({ Title = "Hooked Teammates", Content = string.format("Found %d hooked teammate(s).", count), Duration = 2.5 })
    end
})

V_RescueSection:Button({
    Title = "⚡ Go & Rescue Selected Teammate",
    Description = "Travels to selected hooked friend using chosen travel mode and unhooks them",
    Callback = function()
        local hookedList = getHookedTeammatesList()
        if #hookedList == 0 then
            WindUI:Notify({ Title = "Rescue Notice", Content = "No hooked teammates currently found!", Duration = 2.5 })
            return
        end

        local target = nil
        if selectedHookedTeammateLabel and selectedHookedTeammateLabel ~= "No Hooked Teammates" then
            for _, item in ipairs(hookedList) do
                if item.label == selectedHookedTeammateLabel or item.name == selectedHookedTeammateLabel or item.label:find(selectedHookedTeammateLabel, 1, true) then
                    target = item
                    break
                end
            end
        end

        if not target then
            target = hookedList[1]
        end

        task.spawn(function()
            executeTeammateUnhook(target.character, target.player.DisplayName or target.name)
        end)
    end
})

V_RescueSection:Button({
    Title = "⚡ Instant Rescue Nearest Hooked Friend",
    Description = "Finds nearest hooked friend, travels via chosen travel mode and unhooks them immediately",
    Callback = function()
        local targetChar, targetPlr = nil, nil
        local shortestDist = math.huge
        local myChar = player.Character
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if not myHrp then return end

        for _, plr in ipairs(Players:GetPlayers()) do
            if plr ~= player and plr.Character and isCharacterHooked(plr.Character) then
                local sHrp = plr.Character:FindFirstChild("HumanoidRootPart")
                if sHrp then
                    local d = (myHrp.Position - sHrp.Position).Magnitude
                    if d < shortestDist then
                        shortestDist = d
                        targetChar = plr.Character
                        targetPlr = plr
                    end
                end
            end
        end

        if not targetChar then
            WindUI:Notify({ Title = "Rescue Notice", Content = "No hooked teammates detected!", Duration = 2.5 })
            return
        end

        task.spawn(function()
            executeTeammateUnhook(targetChar, targetPlr.DisplayName or targetPlr.Name)
        end)
    end
})

V_RescueSection:Toggle({
    Title = "Auto Save Teammate (Continuous)",
    Description = "Continuously rescues hooked teammates & revives knocked teammates using chosen travel mode",
    Default = false,
    Callback = function(v)
        autoSaveEnabled = v
        saveSession = saveSession + 1
        local thisSession = saveSession
        local remotes = getVDRemotes()

        if not v then
            pcall(function()
                if player.Character then
                    player.Character:SetAttribute("isUnhooking", false)
                    player.Character:SetAttribute("isHealing", false)
                end
                if remotes.Healing and remotes.Healing:FindFirstChild("Reset") then
                    remotes.Healing.Reset:FireServer(player.Character)
                end
            end)
            return
        end

        local function checkSaveActive()
            return autoSaveEnabled and (saveSession == thisSession) and scriptRunning
        end

        task.spawn(function()
            local lastNoticeTime = 0
            while checkSaveActive() do
                pcall(function()
                    if isPlayerKiller and isPlayerKiller() then
                        task.wait(1)
                        return
                    end

                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if not myHrp then task.wait(0.5) return end

                    local targetChar, targetPlr, targetDist, rescueType = findNearestRescuableTeammate()
                    if not targetChar or not targetPlr or not checkSaveActive() then
                        task.wait(0.4)
                        return
                    end

                    local targetHrp = targetChar:FindFirstChild("HumanoidRootPart")
                    if not targetHrp then task.wait(0.4) return end

                    -- Rate-limited notice of rescue attempt
                    if (tick() - lastNoticeTime) > 6 then
                        lastNoticeTime = tick()
                        local actionWord = (rescueType == "hooked") and "Unhooking" or "Reviving"
                        local emoji = (rescueType == "hooked") and "🪝" or "🩹"
                        WindUI:Notify({ Title = emoji .. " Priority Rescue", Content = string.format("%s teammate: %s (via %s)", actionWord, targetPlr.Name, rescueTravelMode), Duration = 2.5 })
                    end

                    -- 1. RESCUE HOOKED TEAMMATE
                    if rescueType == "hooked" then
                        local unhookPt = findUnhookPointForTeammate(targetChar)
                        local travelDest = unhookPt or targetHrp

                        local dist = (myHrp.Position - travelDest.Position).Magnitude
                        if dist > 5.2 then
                            travelToPoint(travelDest, 4.8, function()
                                return checkSaveActive() and isCharacterHooked(targetChar)
                            end, true, 12, rescueTravelMode)
                        end

                        if not checkSaveActive() then return end

                        local finalDist = (myHrp.Position - travelDest.Position).Magnitude
                        if finalDist <= 7.5 and isCharacterHooked(targetChar) then
                            if remotes.Carry and remotes.Carry:FindFirstChild("UnHookEvent") then
                                local CS = game:GetService("CollectionService")
                                pcall(function() CS:RemoveTag(myHrp, "doing action") end)
                                pcall(function() CS:RemoveTag(myChar, "doing action") end)
                                pcall(function()
                                    myChar:SetAttribute("isUnhooking", true)
                                    remotes.Carry.UnHookEvent:FireServer(targetChar, myChar)
                                    if unhookPt and unhookPt ~= targetHrp then
                                        remotes.Carry.UnHookEvent:FireServer(unhookPt, myChar)
                                    end
                                end)

                                local heldPrompts = {}
                                pcall(function()
                                    local seen = {}
                                    local function addPrompt(prompt)
                                        if prompt and prompt:IsA("ProximityPrompt") and not seen[prompt] and not prompt:IsDescendantOf(myChar) then
                                            seen[prompt] = true
                                            local origDist = prompt.MaxActivationDistance
                                            local origLOS = prompt.RequiresLineOfSight
                                            pcall(function()
                                                prompt.Enabled = true
                                                prompt.RequiresLineOfSight = false
                                                if prompt.MaxActivationDistance < 25 then prompt.MaxActivationDistance = 25 end
                                            end)
                                            pcall(function() prompt:InputHoldBegin() end)
                                            if typeof(fireproximityprompt) == "function" then
                                                pcall(fireproximityprompt, prompt)
                                            end
                                            table.insert(heldPrompts, { prompt = prompt, origDist = origDist, origLOS = origLOS })
                                        end
                                    end
                                    for _, prompt in ipairs(targetChar:GetDescendants()) do
                                        if prompt:IsA("ProximityPrompt") then addPrompt(prompt) end
                                    end
                                    if unhookPt and unhookPt.Parent then
                                        local hookModel = unhookPt:FindFirstAncestorOfClass("Model")
                                        local root = (hookModel and hookModel ~= workspace and hookModel ~= targetChar) and hookModel or unhookPt.Parent
                                        for _, prompt in ipairs(root:GetDescendants()) do
                                            if prompt:IsA("ProximityPrompt") then addPrompt(prompt) end
                                        end
                                    end
                                end)

                                local rescueTimeout = tick() + 2.4
                                while isCharacterHooked(targetChar) and tick() < rescueTimeout and checkSaveActive() do
                                    task.wait(0.1)
                                end

                                for _, item in ipairs(heldPrompts) do
                                    pcall(function() item.prompt:InputHoldEnd() end)
                                    pcall(function()
                                        item.prompt.MaxActivationDistance = item.origDist
                                        item.prompt.RequiresLineOfSight = item.origLOS
                                    end)
                                end
                                pcall(function() myChar:SetAttribute("isUnhooking", false) end)

                                if not isCharacterHooked(targetChar) then
                                    WindUI:Notify({ Title = "🪝 Saved Teammate!", Content = "Unhooked " .. targetPlr.Name .. "!", Duration = 2.5 })
                                    task.wait(0.4)
                                end
                            end
                        end

                    -- 2. REVIVE / HEAL KNOCKED DOWN TEAMMATE
                    elseif rescueType == "knocked" then
                        local dist = (myHrp.Position - targetHrp.Position).Magnitude
                        if dist > 4.5 then
                            travelToPoint(targetHrp, 4.0, function()
                                return checkSaveActive() and isCharacterKnocked(targetChar)
                            end, true, 12, rescueTravelMode)
                        end

                        if not checkSaveActive() then return end

                        local finalDist = (myHrp.Position - targetHrp.Position).Magnitude
                        if finalDist <= 6.0 and isCharacterKnocked(targetChar) then
                            if remotes.Healing and remotes.Healing:FindFirstChild("HealEvent") then
                                local healGuid = HttpService:GenerateGUID(false)
                                pcall(function()
                                    myChar:SetAttribute("isHealing", true)
                                    remotes.Healing.HealEvent:FireServer(targetHrp, true, healGuid, myChar)
                                end)

                                local healTimeout = tick() + 8.0
                                while isCharacterKnocked(targetChar) and tick() < healTimeout and checkSaveActive() do
                                    pcall(function()
                                        remotes.Healing.HealEvent:FireServer(targetHrp, true, healGuid, myChar)
                                    end)
                                    -- Real-time killer interrupt check
                                    local k = getKiller()
                                    if k and k:FindFirstChild("HumanoidRootPart") and (myHrp.Position - k.HumanoidRootPart.Position).Magnitude < 14 then
                                        break
                                    end
                                    task.wait(0.4)
                                end

                                pcall(function()
                                    myChar:SetAttribute("isHealing", false)
                                    if remotes.Healing:FindFirstChild("Reset") then
                                        remotes.Healing.Reset:FireServer(myChar)
                                    end
                                end)

                                if not isCharacterKnocked(targetChar) then
                                    WindUI:Notify({ Title = "🩹 Revived Teammate!", Content = "Healed & revived " .. targetPlr.Name .. "!", Duration = 2.5 })
                                    task.wait(0.3)
                                end
                            end
                        end
                    end
                end)
                task.wait(0.2)
            end
        end)
    end
})
end

-- ============================================================
-- RESCUE FRIEND EX (INSTANT UNDERGROUND UNHOOK SYSTEM)
-- ============================================================
pcall(function()
    local RunService = game:GetService("RunService")
    local CollectionService = game:GetService("CollectionService")

    local rescueEXSteppedConn = nil
    local rescueEXHeartbeatConn = nil
    local rescueEXOriginalCFrame = nil
    local currentRescueTargetChar = nil
    local rescueEXAnchorPart = nil
    local rescueEXGroundY = nil
    local rescueEXDepthStage = 1
    local rescueEXTransiting = false

    local function unlockRescueEXMotion(myChar, myHrp, restoreCollision)
        pcall(function()
            if myHrp then
                if myHrp.Anchored then myHrp.Anchored = false end
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                pcall(function() CollectionService:RemoveTag(myHrp, "doing action") end)
            end
            if myChar then
                if myChar:GetAttribute("Rooted") == true then myChar:SetAttribute("Rooted", false) end
                if myChar:GetAttribute("Immobile") == true then myChar:SetAttribute("Immobile", false) end
                if myChar:GetAttribute("AC_ServerAnchor") ~= nil then myChar:SetAttribute("AC_ServerAnchor", nil) end
                pcall(function() CollectionService:RemoveTag(myChar, "doing action") end)
                local hum = myChar:FindFirstChildOfClass("Humanoid")
                if hum and hum.PlatformStand then
                    hum.PlatformStand = false
                end
                if restoreCollision then
                    for _, part in ipairs(myChar:GetDescendants()) do
                        if part:IsA("BasePart") then
                            if part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" then
                                part.CanCollide = true
                            end
                        end
                    end
                end
            end
        end)
    end

    local function stopRescueEX(restorePosition)
        vdESPState.rescueEXSession = (vdESPState.rescueEXSession or 0) + 1
        vdESPState.rescueEXHoldPos = nil
        vdESPState.rescueEXPaused = false
        vdESPState.rescueEXWantsPriority = false
        rescueEXTransiting = false
        currentRescueTargetChar = nil
        rescueEXAnchorPart = nil
        rescueEXGroundY = nil
        rescueEXDepthStage = 1

        if rescueEXSteppedConn then
            pcall(function() rescueEXSteppedConn:Disconnect() end)
            rescueEXSteppedConn = nil
        end
        if rescueEXHeartbeatConn then
            pcall(function() rescueEXHeartbeatConn:Disconnect() end)
            rescueEXHeartbeatConn = nil
        end

        pcall(function()
            local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            if myChar then
                myChar:SetAttribute("isUnhooking", false)
                unlockRescueEXMotion(myChar, myHrp, true)
                if vdESPState.setMovementBypass then
                    vdESPState.setMovementBypass(myChar, false)
                end
            end
            if restorePosition and rescueEXOriginalCFrame and myHrp and not ghostRepairEXEnabled and not ghostRepairEnabled then
                if vdESPState.microTransitTo then
                    vdESPState.microTransitTo(myChar, myHrp, rescueEXOriginalCFrame.Position, nil, false)
                end
                myHrp.CFrame = rescueEXOriginalCFrame
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
                rescueEXOriginalCFrame = nil
            else
                rescueEXOriginalCFrame = nil
            end
            if unlockCameraAndMovement then
                unlockCameraAndMovement()
            end
        end)
    end

    local function getDesiredRescuePos(anchorPos, targetPos, groundY, depthStage)
        local offsetsGround = { 3.2, 2.7, 2.1 }
        local offsetsRaw = { 5.4, 4.6, 3.8 }
        local idx = math.clamp(depthStage or 1, 1, 3)

        local refPos = anchorPos or targetPos
        local minTargetAnchorY = targetPos and math.min(refPos.Y, targetPos.Y) or refPos.Y
        local maxTargetAnchorY = targetPos and math.max(refPos.Y, targetPos.Y) or refPos.Y

        local desiredY
        if groundY then
            desiredY = groundY - offsetsGround[idx]
            -- Guarantee distance to BOTH hook anchor and hooked survivor stays within server UnHook reach (<= ~6.6 - 7.3 studs)
            local minReachY = math.max(minTargetAnchorY - 6.3, maxTargetAnchorY - 7.2)
            if desiredY < minReachY then
                desiredY = math.min(groundY - 1.8, minReachY)
            end
        else
            desiredY = minTargetAnchorY - offsetsRaw[idx]
        end

        return Vector3.new(refPos.X, desiredY, refPos.Z)
    end

    local function findHookGroundY(anchorPart, anchorPos, targetChar)
        local hookModel = anchorPart and anchorPart:FindFirstAncestorOfClass("Model")
        if hookModel == workspace or hookModel == targetChar then
            hookModel = nil
        end
        if vdESPState.findFloorYBelow then
            return vdESPState.findFloorYBelow(anchorPos.X, anchorPos.Y, anchorPos.Z, hookModel)
        end
        return nil
    end

    local function getEffectiveRescueSafeDist()
        local userSafe = tonumber(vdESPState.rescueEXSafeDist)
        if userSafe == nil then userSafe = 100 end
        if vdESPState.autoFleeEnabled then
            local fleeMin = math.min(tonumber(vdESPState.autoFleeDistance) or 100, 120)
            return math.max(userSafe, fleeMin)
        end
        return userSafe
    end

    local function isKillerNearHookTarget(targetChar, anchorPart, safeDist)
        if (safeDist or 0) <= 0 then return false end
        local killer = getKiller and getKiller()
        local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
        if not kHrp then return false end
        local tHrp = targetChar and targetChar:FindFirstChild("HumanoidRootPart")
        if tHrp and (kHrp.Position - tHrp.Position).Magnitude <= safeDist then
            return true
        end
        if anchorPart and anchorPart.Parent and (kHrp.Position - anchorPart.Position).Magnitude <= safeDist then
            return true
        end
        return false
    end

    local function enforceRescueEXUndergroundPos(threshold)
        if not vdESPState.rescueEXEnabled or vdESPState.rescueEXPaused or rescueEXTransiting then return end
        if vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking then return end
        if vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking then return end

        local myChar = player.Character
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if not myChar or not myHrp or isCharacterKnocked(myChar) or isCharacterHooked(myChar) or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar)) then return end

        if vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, true)
        end

        -- Keep live coordinates tightly synchronized with hook anchor & hooked teammate
        local liveAnchorPos = (rescueEXAnchorPart and rescueEXAnchorPart.Parent) and rescueEXAnchorPart.Position or nil
        local liveTargetHrp = (currentRescueTargetChar and currentRescueTargetChar.Parent) and currentRescueTargetChar:FindFirstChild("HumanoidRootPart") or nil
        local liveTargetPos = liveTargetHrp and liveTargetHrp.Position or nil
        if liveAnchorPos or liveTargetPos then
            vdESPState.rescueEXHoldPos = getDesiredRescuePos(liveAnchorPos, liveTargetPos, rescueEXGroundY, rescueEXDepthStage)
        end

        local targetPos = vdESPState.rescueEXHoldPos
        if not targetPos then return end

        if myHrp.CanCollide then
            for _, part in ipairs(myChar:GetDescendants()) do
                if part:IsA("BasePart") and part.CanCollide then
                    part.CanCollide = false
                end
            end
        end

        local wasAnchored = myHrp.Anchored
        if wasAnchored then
            myHrp.Anchored = false
        end
        myHrp.AssemblyLinearVelocity = Vector3.zero
        myHrp.AssemblyAngularVelocity = Vector3.zero

        local realDist = (myHrp.Position - targetPos).Magnitude
        if realDist > (threshold or 0.25) or wasAnchored then
            if myChar:GetAttribute("Rooted") == true then myChar:SetAttribute("Rooted", false) end
            if myChar:GetAttribute("Immobile") == true then myChar:SetAttribute("Immobile", false) end
            if myChar:GetAttribute("AC_ServerAnchor") ~= nil then myChar:SetAttribute("AC_ServerAnchor", nil) end
            for _, part in ipairs(myChar:GetDescendants()) do
                if part:IsA("BasePart") and part.CanCollide then
                    part.CanCollide = false
                end
            end
            myHrp.CFrame = CFrame.new(targetPos)
        end
    end

    local function findNearestHookedTeammateEX(myHrp)
        local bestChar, bestPlr, bestDist = nil, nil, math.huge
        local safeDist = getEffectiveRescueSafeDist()
        for _, plr in ipairs(Players:GetPlayers()) do
            if plr ~= player and plr.Character and plr.Character:IsDescendantOf(workspace) then
                if (not isTeammateRescuable or isTeammateRescuable(plr)) and isCharacterHooked(plr.Character) then
                    local tHrp = plr.Character:FindFirstChild("HumanoidRootPart")
                    if tHrp then
                        local unhookPt = findUnhookPointForTeammate and findUnhookPointForTeammate(plr.Character)
                        if not isKillerNearHookTarget(plr.Character, unhookPt, safeDist) then
                            local d = (myHrp.Position - tHrp.Position).Magnitude
                            if d < bestDist then
                                bestDist = d
                                bestChar = plr.Character
                                bestPlr = plr
                            end
                        end
                    end
                end
            end
        end
        return bestChar, bestPlr, bestDist
    end

    local function collectHookPrompts(targetChar, unhookPt, myChar)
        local collected = {}
        local seen = {}

        local function tryAddPrompt(p)
            if not p or not p:IsA("ProximityPrompt") or seen[p] or p:IsDescendantOf(myChar) then return end
            local act = (p.ActionText or ""):lower()
            local nm = (p.Name or ""):lower()
            if act:find("heal") or nm:find("sabotage") or act:find("sabotage") then return end
            if p.Enabled or act:find("unhook") or act:find("rescue") or act:find("save") or nm:find("unhook") then
                seen[p] = true
                table.insert(collected, p)
            end
        end

        local function scanRoot(root)
            if not root then return end
            for _, desc in ipairs(root:GetDescendants()) do
                if desc:IsA("ProximityPrompt") then
                    tryAddPrompt(desc)
                end
            end
        end

        scanRoot(targetChar)
        if unhookPt then
            scanRoot(unhookPt)
            local hookModel = unhookPt:FindFirstAncestorOfClass("Model")
            if hookModel and hookModel ~= workspace and hookModel ~= targetChar then
                scanRoot(hookModel)
            elseif unhookPt.Parent then
                scanRoot(unhookPt.Parent)
            end
        end

        local refPos = (unhookPt and unhookPt.Position) or (targetChar:FindFirstChild("HumanoidRootPart") and targetChar.HumanoidRootPart.Position)
        if refPos then
            pcall(function()
                local map = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
                local hooksFolder = (map and (map:FindFirstChild("Hooks") or map:FindFirstChild("hooks")))
                    or workspace:FindFirstChild("Hooks") or workspace:FindFirstChild("hooks")
                if hooksFolder then
                    for _, obj in ipairs(hooksFolder:GetDescendants()) do
                        if obj:IsA("ProximityPrompt") then
                            local pPart = (obj.Parent and obj.Parent:IsA("BasePart")) and obj.Parent or nil
                            if pPart and (pPart.Position - refPos).Magnitude <= 18 then
                                tryAddPrompt(obj)
                            end
                        end
                    end
                end
            end)
            pcall(function()
                local op = OverlapParams.new()
                op.FilterType = Enum.RaycastFilterType.Exclude
                op.FilterDescendantsInstances = { myChar }
                for _, part in ipairs(workspace:GetPartBoundsInRadius(refPos, 18, op)) do
                    for _, desc in ipairs(part:GetDescendants()) do
                        if desc:IsA("ProximityPrompt") then
                            tryAddPrompt(desc)
                        end
                    end
                end
            end)
        end

        return collected
    end

    local function beginUnhookAttempt(remotes, targetChar, unhookPt, myChar, stage)
        pcall(function()
            local myHrp = myChar:FindFirstChild("HumanoidRootPart")
            if myHrp then
                pcall(function() CollectionService:RemoveTag(myHrp, "doing action") end)
            end
            pcall(function() CollectionService:RemoveTag(myChar, "doing action") end)
            myChar:SetAttribute("isRepairing", false)
            myChar:SetAttribute("isHealing", false)
            myChar:SetAttribute("isExiting", false)
            if myChar:GetAttribute("Rooted") == true then myChar:SetAttribute("Rooted", false) end
            if myChar:GetAttribute("Immobile") == true then myChar:SetAttribute("Immobile", false) end
            myChar:SetAttribute("isUnhooking", true)

            if remotes and remotes.Carry and remotes.Carry:FindFirstChild("UnHookEvent") then
                if stage == 1 then
                    remotes.Carry.UnHookEvent:FireServer(targetChar, myChar)
                elseif stage == 2 then
                    remotes.Carry.UnHookEvent:FireServer(targetChar)
                    if unhookPt and unhookPt:IsA("BasePart") and unhookPt ~= targetChar:FindFirstChild("HumanoidRootPart") then
                        remotes.Carry.UnHookEvent:FireServer(unhookPt, myChar)
                    end
                else
                    if unhookPt and unhookPt:IsA("BasePart") and unhookPt ~= targetChar:FindFirstChild("HumanoidRootPart") then
                        remotes.Carry.UnHookEvent:FireServer(unhookPt, myChar)
                    end
                    remotes.Carry.UnHookEvent:FireServer(targetChar, myChar)
                end
            end
        end)

        local prompts = collectHookPrompts(targetChar, unhookPt, myChar)
        local heldState = {}
        for _, prompt in ipairs(prompts) do
            local origHold = prompt.HoldDuration
            local origDist = prompt.MaxActivationDistance
            local origLOS = prompt.RequiresLineOfSight
            pcall(function()
                prompt.Enabled = true
                prompt.RequiresLineOfSight = false
                if prompt.MaxActivationDistance < 25 then
                    prompt.MaxActivationDistance = 25
                end
                if stage == 2 and prompt.HoldDuration > 0 then
                    prompt.HoldDuration = 0
                end
            end)
            pcall(function() prompt:InputHoldBegin() end)
            if typeof(fireproximityprompt) == "function" then
                pcall(fireproximityprompt, prompt)
            end
            table.insert(heldState, { prompt = prompt, origHold = origHold, origDist = origDist, origLOS = origLOS })
        end
        return heldState
    end

    local function endUnhookAttempt(heldState)
        if not heldState then return end
        for _, item in ipairs(heldState) do
            local p = item.prompt
            if p and p.Parent then
                pcall(function() p:InputHoldEnd() end)
                pcall(function()
                    p.HoldDuration = item.origHold
                    p.MaxActivationDistance = item.origDist
                    p.RequiresLineOfSight = item.origLOS
                end)
            end
        end
    end

    local function startRescueEXThread()
        vdESPState.rescueEXSession = (vdESPState.rescueEXSession or 0) + 1
        local mySession = vdESPState.rescueEXSession
        local function isSessionValid()
            return vdESPState.rescueEXEnabled == true and mySession == vdESPState.rescueEXSession and scriptRunning
        end

        if rescueEXSteppedConn then
            pcall(function() rescueEXSteppedConn:Disconnect() end)
            rescueEXSteppedConn = nil
        end
        if rescueEXHeartbeatConn then
            pcall(function() rescueEXHeartbeatConn:Disconnect() end)
            rescueEXHeartbeatConn = nil
        end

        -- 1a. Pre-simulation Stepped physics override + NoClip bypass (prevents floor push-back on Killer POV)
        rescueEXSteppedConn = RunService.Stepped:Connect(function()
            if not isSessionValid() then
                if rescueEXSteppedConn then
                    pcall(function() rescueEXSteppedConn:Disconnect() end)
                    rescueEXSteppedConn = nil
                end
                return
            end
            pcall(function()
                enforceRescueEXUndergroundPos(0.25)
            end)
        end)

        -- 1b. Post-simulation Heartbeat underground lock
        rescueEXHeartbeatConn = RunService.Heartbeat:Connect(function()
            if not isSessionValid() then
                if rescueEXHeartbeatConn then
                    pcall(function() rescueEXHeartbeatConn:Disconnect() end)
                    rescueEXHeartbeatConn = nil
                end
                return
            end
            pcall(function()
                enforceRescueEXUndergroundPos(0.25)
            end)
        end)

        -- (rescueEXSteppedConn + rescueEXHeartbeatConn already enforce underground lock without a redundant 3rd spin loop)

        -- 3. Main Hooked Teammate Detector & 3-Fail -> 2s Pause Anti-Stall Unhook Thread
        task.spawn(function()
            local trackedChar = nil
            local rescueFailCount = 0

            while isSessionValid() do
                local ok = pcall(function()
                    if isPlayerKiller and isPlayerKiller() then
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                        rescueFailCount = 0
                        task.wait(0.3)
                        return
                    end

                    local myChar = player.Character
                    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if not myChar or not myHrp or not hum or hum.Health <= 0 then
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                        rescueEXOriginalCFrame = nil
                        rescueFailCount = 0
                        task.wait(0.2)
                        return
                    end

                    if trackedChar ~= myChar then
                        trackedChar = myChar
                        rescueEXOriginalCFrame = nil
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                        rescueFailCount = 0
                    end

                    if (isEntityInLobbyOrSpectating and isEntityInLobbyOrSpectating(myChar, player))
                        or (vdESPState and vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro())
                        or (vdESPState and vdESPState.isActualKiller and vdESPState.isActualKiller())
                        or autoCatchEnabled or autoCatchEXEnabled
                        or isCharacterHooked(myChar)
                        or isCharacterKnocked(myChar)
                        or (vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
                        or (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
                        or myChar:GetAttribute("IsCarried") == true then
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                        myChar:SetAttribute("isUnhooking", false)
                        rescueFailCount = 0
                        task.wait(0.25)
                        return
                    end

                    if vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking then
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        myChar:SetAttribute("isUnhooking", false)
                        unlockRescueEXMotion(myChar, myHrp, true)
                        task.wait(0.15)
                        return
                    end

                    local targetChar, targetPlr = findNearestHookedTeammateEX(myHrp)
                    if not targetChar or not targetPlr then
                        local wasRescuing = (vdESPState.rescueEXHoldPos ~= nil or currentRescueTargetChar ~= nil or vdESPState.rescueEXWantsPriority)
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                        rescueEXGroundY = nil
                        rescueEXDepthStage = 1
                        rescueFailCount = 0
                        myChar:SetAttribute("isUnhooking", false)
                        if wasRescuing then
                            unlockRescueEXMotion(myChar, myHrp, true)
                            if vdESPState.setMovementBypass then
                                vdESPState.setMovementBypass(myChar, false)
                            end
                            local hasNextPriorityEX = ghostRepairEXEnabled or ghostRepairEnabled or ((vdESPState.autoLeverEXEnabled or vdESPState.autoExitEXEnabled) and vdESPState.autoLeverEXWantsPriority)
                            if ghostAutoReturn and rescueEXOriginalCFrame and not hasNextPriorityEX then
                                if vdESPState.microTransitTo then
                                    vdESPState.microTransitTo(myChar, myHrp, rescueEXOriginalCFrame.Position, isSessionValid, false)
                                end
                                myHrp.CFrame = rescueEXOriginalCFrame
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                                rescueEXOriginalCFrame = nil
                            else
                                rescueEXOriginalCFrame = nil
                            end
                            if unlockCameraAndMovement then
                                pcall(unlockCameraAndMovement)
                            end
                        end
                        task.wait(0.20)
                        return
                    end

                    local targetHrp = targetChar:FindFirstChild("HumanoidRootPart")
                    if not targetHrp then
                        vdESPState.rescueEXWantsPriority = false
                        task.wait(0.1)
                        return
                    end

                    if not rescueEXOriginalCFrame then
                        rescueEXOriginalCFrame = myHrp.CFrame
                    end

                    -- Claim top rescue priority over Lever EX & Generator EX immediately when a safe hooked friend exists
                    vdESPState.rescueEXWantsPriority = true

                    local unhookPt = findUnhookPointForTeammate and findUnhookPointForTeammate(targetChar) or targetHrp
                    local anchorPart = (unhookPt and unhookPt.Parent) and unhookPt or targetHrp
                    local groundY = findHookGroundY(anchorPart, anchorPart.Position, targetChar)
                    local destPos = getDesiredRescuePos(anchorPart.Position, targetHrp.Position, groundY, rescueEXDepthStage)
                    local safeDist = getEffectiveRescueSafeDist()

                    -- Micro-burst transit underground FIRST (prevents server anti-cheat rollback on >22 stud teleports)
                    rescueEXTransiting = true
                    vdESPState.rescueEXHoldPos = nil
                    currentRescueTargetChar = nil
                    rescueEXAnchorPart = nil
                    rescueEXGroundY = groundY

                    if vdESPState.microTransitTo then
                        vdESPState.microTransitTo(myChar, myHrp, destPos, function()
                            return isSessionValid()
                                and targetChar.Parent
                                and isCharacterHooked(targetChar)
                                and not isCharacterKnocked(myChar)
                                and not isCharacterHooked(myChar)
                                and not (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
                                and not isKillerNearHookTarget(targetChar, anchorPart, safeDist)
                        end, true)
                    end
                    if not isSessionValid()
                        or not targetChar.Parent
                        or not isCharacterHooked(targetChar)
                        or isCharacterKnocked(myChar)
                        or (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
                        or isKillerNearHookTarget(targetChar, anchorPart, safeDist) then
                        rescueEXTransiting = false
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        return
                    end

                    currentRescueTargetChar = targetChar
                    rescueEXAnchorPart = anchorPart
                    vdESPState.rescueEXHoldPos = destPos
                    rescueEXTransiting = false

                    -- Settle pinned underground 0.12s so server commits underground location before UnHook fires
                    local settleEnd = tick() + 0.12
                    while tick() < settleEnd
                        and isSessionValid()
                        and targetChar.Parent
                        and isCharacterHooked(targetChar)
                        and not isCharacterKnocked(myChar)
                        and not isKillerNearHookTarget(targetChar, anchorPart, safeDist) do
                        enforceRescueEXUndergroundPos(0.15)
                        task.wait(0.0001)
                    end

                    if not isSessionValid()
                        or not targetChar.Parent
                        or not isCharacterHooked(targetChar)
                        or isCharacterKnocked(myChar)
                        or (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
                        or isKillerNearHookTarget(targetChar, anchorPart, safeDist) then
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        return
                    end

                    local remotes = getVDRemotes and getVDRemotes()
                    local heldPrompts = beginUnhookAttempt(remotes, targetChar, unhookPt, myChar, rescueEXDepthStage)

                    local attemptStart = tick()
                    local lastFallbackPulse = tick()
                    local abortedBySafety = false

                    -- Hold uninterrupted for full ~1.85s channel window (no mid-hold fireproximityprompt resets!)
                    while isSessionValid()
                        and targetChar.Parent
                        and isCharacterHooked(targetChar)
                        and not isCharacterHooked(myChar)
                        and not isCharacterKnocked(myChar)
                        and not (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking)
                        and not (vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking) do

                        if isKillerNearHookTarget(targetChar, anchorPart, safeDist) then
                            abortedBySafety = true
                            break
                        end

                        if rescueEXDepthStage == 3 and (tick() - lastFallbackPulse) >= 0.45 then
                            lastFallbackPulse = tick()
                            if remotes and remotes.Carry and remotes.Carry:FindFirstChild("UnHookEvent") then
                                pcall(function()
                                    if unhookPt and unhookPt:IsA("BasePart") and unhookPt ~= targetHrp then
                                        remotes.Carry.UnHookEvent:FireServer(unhookPt, myChar)
                                    end
                                    remotes.Carry.UnHookEvent:FireServer(targetChar, myChar)
                                end)
                            end
                        end

                        if (tick() - attemptStart) >= 1.85 then
                            break
                        end

                        task.wait(0.05)
                    end

                    endUnhookAttempt(heldPrompts)

                    -- Clean up current attempt state
                    pcall(function()
                        if myChar and myChar.Parent then
                            myChar:SetAttribute("isUnhooking", false)
                            CollectionService:RemoveTag(myHrp, "doing action")
                            CollectionService:RemoveTag(myChar, "doing action")
                        end
                    end)

                    if abortedBySafety
                        or isCharacterKnocked(myChar)
                        or isCharacterHooked(myChar)
                        or (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking) then
                        vdESPState.rescueEXHoldPos = nil
                        vdESPState.rescueEXWantsPriority = false
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                        unlockRescueEXMotion(myChar, myHrp, true)
                        if vdESPState.setMovementBypass then
                            vdESPState.setMovementBypass(myChar, false)
                        end
                        task.wait(0.15)
                        return
                    end

                    -- Check whether rescue succeeded or failed
                    if not targetChar.Parent or not isCharacterHooked(targetChar) then
                        rescueFailCount = 0
                        rescueEXDepthStage = 1
                        vdESPState.rescueEXHoldPos = nil
                        currentRescueTargetChar = nil
                        rescueEXAnchorPart = nil
                    elseif isSessionValid()
                        and not isCharacterHooked(myChar)
                        and not isCharacterKnocked(myChar)
                        and not (vdESPState.autoFleeEnabled and vdESPState.autoFleeBlocking) then
                        rescueFailCount = rescueFailCount + 1
                        if rescueFailCount >= 3 then
                            -- Turn off instant underground teleport & unhook for 2s after 3 consecutive fails, then retry
                            vdESPState.rescueEXPaused = true
                            vdESPState.rescueEXHoldPos = nil
                            currentRescueTargetChar = nil
                            rescueEXAnchorPart = nil
                            unlockRescueEXMotion(myChar, myHrp, true)
                            if vdESPState.setMovementBypass then
                                vdESPState.setMovementBypass(myChar, false)
                            end
                            local pauseEnd = tick() + 2.0
                            while tick() < pauseEnd
                                and isSessionValid()
                                and not isCharacterKnocked(myChar)
                                and not (vdESPState.fleeKnockEXEnabled and vdESPState.fleeKnockEXBlocking) do
                                task.wait(0.05)
                            end
                            rescueFailCount = 0
                            rescueEXDepthStage = 1
                            vdESPState.rescueEXPaused = false
                        else
                            rescueEXDepthStage = (rescueEXDepthStage % 3) + 1
                            task.wait(0.08)
                        end
                    end
                end)
                task.wait(ok and 0.05 or 0.15)
            end

            stopRescueEX(true)
        end)
    end

    vdESPState.rescueEXToggle = V_SurvivorEXSection:Toggle({
        Title = "Rescue Friend EX",
        Description = "Priority underground rescue when no Killer is near hook (pauses Gen EX, 2s reset after 3 fails)",
        Default = false,
        Callback = function(v)
            vdESPState.rescueEXEnabled = v
            if v then
                startRescueEXThread()
            else
                stopRescueEX(true)
            end
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Rescue Safe Distance (Killer)",
        Description = "Only rescue hooked teammate when Killer is farther than this distance (0 - 150 studs, default 100)",
        Step = 5,
        Value = {
            Min = 0,
            Max = 150,
            Default = 100,
        },
        Callback = function(val)
            vdESPState.rescueEXSafeDist = tonumber(val) or 100
        end
    })
end)

-- ============================================================
-- TEST UNDERGROUND TELEPORT & DIAGNOSTIC TEST LAB (UNDERGROUND FIX & ESCAPE)
-- ============================================================
pcall(function()
    local CollectionService = game:GetService("CollectionService")
    local HttpService = game:GetService("HttpService")
    local CoreGui = game:GetService("CoreGui")

    local testSteppedConn = nil
    local testHeartbeatConn = nil
    local testStandFloorY = nil

    local function setPartsNoCollide(char, state)
        if not char then return end
        for _, part in ipairs(char:GetDescendants()) do
            if part:IsA("BasePart") then
                if state then
                    if part.CanCollide then part.CanCollide = false end
                elseif part.Name == "HumanoidRootPart" or part.Name == "Torso" or part.Name == "UpperTorso" or part.Name == "LowerTorso" then
                    part.CanCollide = true
                end
            end
        end
    end

    local function restoreTestCollisionsAndSurface(myChar, myHrp, floorRef, restoreSurface)
        pcall(function()
            if myHrp then
                if restoreSurface and floorRef and myHrp.Position.Y < (floorRef - 0.5) then
                    myHrp.CFrame = CFrame.new(myHrp.Position.X, floorRef + 3.2, myHrp.Position.Z)
                end
                if not vdESPState.testHonestAnchorMode then
                    myHrp.Anchored = false
                end
                myHrp.AssemblyLinearVelocity = Vector3.zero
                myHrp.AssemblyAngularVelocity = Vector3.zero
            end
            if myChar then
                setPartsNoCollide(myChar, false)
                if vdESPState.setMovementBypass then
                    vdESPState.setMovementBypass(myChar, false)
                end
            end
        end)
    end

    local function stopTestUnderground(restoreSurface)
        vdESPState.testUndergroundSession = (vdESPState.testUndergroundSession or 0) + 1
        vdESPState.transitMonitoringAnchor = false
        vdESPState.testUndergroundHoldPos = nil
        if testSteppedConn then pcall(function() testSteppedConn:Disconnect() end) testSteppedConn = nil end
        if testHeartbeatConn then pcall(function() testHeartbeatConn:Disconnect() end) testHeartbeatConn = nil end
        local myChar = player.Character
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if myChar and myHrp then
            restoreTestCollisionsAndSurface(myChar, myHrp, testStandFloorY, restoreSurface)
        end
        testStandFloorY = nil
        vdESPState.testLabStatus = "IDLE"
    end

    local function startTestUnderground()
        stopTestUnderground(false)
        local mySession = (vdESPState.testUndergroundSession or 0) + 1
        vdESPState.testUndergroundSession = mySession

        local myChar = player.Character
        local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if not myChar or not myHrp or not hum or hum.Health <= 0 then
            WindUI:Notify({ Title = "Test Underground", Content = "No active character found!", Duration = 2 })
            return
        end

        local standPos = myHrp.Position
        local standX, standZ = standPos.X, standPos.Z
        local floorY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(standX, standPos.Y + 4.0, standZ, nil)) or (standPos.Y - 3.0)
        testStandFloorY = floorY

        local targetDepth = math.clamp(tonumber(vdESPState.testUndergroundDepth) or 7.0, 3.0, 12.0)
        local targetY = floorY - targetDepth
        local curY = standPos.Y
        local arrived = (curY <= targetY + 0.05)
        local testStartedAt = tick()
        local anchorWarned = false
        local snapWarned = false
        vdESPState.testLabStatus = "SINKING..."

        local function isSessionValid()
            return vdESPState.testUndergroundEnabled == true
                and mySession == vdESPState.testUndergroundSession
                and scriptRunning
                and myChar == player.Character
                and myChar.Parent ~= nil
                and myHrp.Parent ~= nil
                and hum.Parent ~= nil
                and hum.Health > 0
        end

        local function checkAnchorRejection(expectedY)
            local acTick = math.max(vdESPState.lastServerAnchorTick or 0, vdESPState.lastACAnchorTick or 0)
            local anchoredNow = myHrp.Anchored or (myChar:GetAttribute("AC_ServerAnchor") ~= nil) or (acTick >= testStartedAt)
            if anchoredNow and not anchorWarned then
                anchorWarned = true
                local sp = tonumber(vdESPState.testUndergroundSpeed) or 20
                vdESPState.testLabStatus = string.format("ANCHORED @ %d/s", math.floor(sp + 0.5))
                print(string.format("[TEST-LAB] Test Underground: SERVER ANCHORED at speed=%d depth=%.1f", math.floor(sp + 0.5), targetDepth))
                WindUI:Notify({
                    Title = "Test Underground",
                    Content = string.format("⚠️ Server anchored at %d studs/s (depth %.1f)!", math.floor(sp + 0.5), targetDepth),
                    Duration = 3
                })
            end
            if not snapWarned and (myHrp.Position.Y - expectedY) > 1.8 then
                snapWarned = true
                vdESPState.testRollbackCount = (vdESPState.testRollbackCount or 0) + 1
                vdESPState.testLabStatus = string.format("Y-SNAP +%.1f", myHrp.Position.Y - expectedY)
                print(string.format("[TEST-LAB] Test Underground: SERVER SNAPPED Y UP by %.1f studs!", myHrp.Position.Y - expectedY))
                WindUI:Notify({
                    Title = "Test Underground",
                    Content = string.format("⚠️ Server snapped Y back up %.1f studs!", myHrp.Position.Y - expectedY),
                    Duration = 3
                })
            end
        end

        if vdESPState.setMovementBypass then
            vdESPState.setMovementBypass(myChar, true)
        end
        setPartsNoCollide(myChar, true)
        vdESPState.transitMonitoringAnchor = true
        vdESPState.testUndergroundHoldPos = Vector3.new(standX, curY, standZ)

        testSteppedConn = RunService.Stepped:Connect(function()
            if not isSessionValid() then return end
            pcall(function()
                setPartsNoCollide(myChar, true)
                if hum.PlatformStand then hum.PlatformStand = false end
                if hum.Sit then hum.Sit = false end
                local hold = vdESPState.testUndergroundHoldPos
                if hold and not myHrp.Anchored and (not vdESPState.testHonestAnchorMode or not anchorWarned) and (myHrp.Position - hold).Magnitude > 0.1 then
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                    myHrp.CFrame = CFrame.new(hold)
                end
            end)
        end)

        testHeartbeatConn = RunService.Heartbeat:Connect(function(dt)
            if not isSessionValid() then
                stopTestUnderground(false)
                return
            end
            pcall(function()
                checkAnchorRejection(curY)
                if vdESPState.testHonestAnchorMode and (myHrp.Anchored or anchorWarned or snapWarned) then
                    return
                end
                if not arrived then
                    local speed = math.clamp(tonumber(vdESPState.testUndergroundSpeed) or 20, 2, 450)
                    local stepY = math.max(0.05, (dt or 0.016) * speed)
                    curY = curY - stepY
                    if curY <= targetY + 0.05 then
                        curY = targetY
                        arrived = true
                        vdESPState.testLabStatus = string.format("HELD %.1f BELOW", targetDepth)
                        print(string.format("[TEST-LAB] Test Underground: ARRIVED depth=%.1f speed=%d", targetDepth, math.floor(speed + 0.5)))
                        WindUI:Notify({
                            Title = "Test Underground",
                            Content = string.format("Underground reached (%.1f studs below floor at %d studs/s)", targetDepth, math.floor(speed + 0.5)),
                            Duration = 2
                        })
                    end
                end
                local targetHold = Vector3.new(standX, curY, standZ)
                vdESPState.testUndergroundHoldPos = targetHold
                if not myHrp.Anchored then
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                    myHrp.CFrame = CFrame.new(targetHold)
                end
            end)
        end)
    end

    vdESPState.testUndergroundToggle = V_SurvivorEXSection:Toggle({
        Title = "Test Underground Teleport",
        Description = "Go straight underground where you stand at the selected speed & depth (returns up when off)",
        Default = false,
        Callback = function(v)
            vdESPState.testUndergroundEnabled = v
            if v then
                startTestUnderground()
            else
                stopTestUnderground(true)
            end
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Test Underground Speed",
        Description = "Speed to descend underground in studs/sec (2 - 450, 450 = ~instant)",
        Step = 1,
        Value = {
            Min = 2,
            Max = 450,
            Default = 20,
        },
        Callback = function(val)
            vdESPState.testUndergroundSpeed = tonumber(val) or 20
        end
    })

    V_SurvivorEXSection:Slider({
        Title = "Test Underground Depth",
        Description = "Target depth in studs below floor for underground test (3.0 - 12.0, default 7.0)",
        Step = 0.5,
        Value = {
            Min = 3.0,
            Max = 12.0,
            Default = 7.0,
        },
        Callback = function(val)
            vdESPState.testUndergroundDepth = tonumber(val) or 7.0
        end
    })

    -- ============================================================
    -- UNDERGROUND FIX & ESCAPE DIAGNOSTIC TEST LAB
    -- ============================================================
    local labHUDGui = nil
    local labHUDLabel = nil
    local labHUDThread = nil

    local function destroyLabHUD()
        if labHUDGui then pcall(function() labHUDGui:Destroy() end) labHUDGui = nil end
        labHUDLabel = nil
    end

    local function ensureLabHUD()
        if labHUDGui and labHUDGui.Parent and labHUDLabel then return end
        destroyLabHUD()
        pcall(function()
            local sg = Instance.new("ScreenGui")
            sg.Name = "RielVDTestLabHUD"
            sg.ResetOnSpawn = false
            sg.IgnoreGuiInset = true
            sg.DisplayOrder = 999999
            local okCg = pcall(function() sg.Parent = CoreGui end)
            if not okCg or not sg.Parent then
                sg.Parent = player:WaitForChild("PlayerGui")
            end

            local lbl = Instance.new("TextLabel")
            lbl.Size = UDim2.new(0, 345, 0, 178)
            lbl.Position = UDim2.new(1, -355, 0, 12)
            lbl.BackgroundColor3 = Color3.fromRGB(16, 18, 26)
            lbl.BackgroundTransparency = 0.22
            lbl.TextColor3 = Color3.fromRGB(235, 245, 255)
            lbl.TextStrokeTransparency = 0.6
            lbl.Font = Enum.Font.Code
            lbl.TextSize = 12
            lbl.TextXAlignment = Enum.TextXAlignment.Left
            lbl.TextYAlignment = Enum.TextYAlignment.Top
            lbl.TextWrapped = true
            lbl.Active = false
            lbl.Parent = sg
            local pad = Instance.new("UIPadding")
            pad.PaddingLeft = UDim.new(0, 8)
            pad.PaddingRight = UDim.new(0, 8)
            pad.PaddingTop = UDim.new(0, 6)
            pad.Parent = lbl
            local cr = Instance.new("UICorner")
            cr.CornerRadius = UDim.new(0, 6)
            cr.Parent = lbl
            labHUDGui = sg
            labHUDLabel = lbl
        end)
    end

    V_TestLabSection:Toggle({
        Title = "Show Live Test Telemetry HUD",
        Description = "Shows real-time depth below floor, HRP Anchored, AC_ServerAnchor, Rollbacks & nearest Gen range",
        Default = false,
        Callback = function(v)
            vdESPState.testHUDEnabled = v
            if not v then
                destroyLabHUD()
                return
            end
            ensureLabHUD()
            if labHUDThread then return end
            labHUDThread = task.spawn(function()
                while vdESPState.testHUDEnabled and scriptRunning do
                    pcall(function()
                        ensureLabHUD()
                        if not labHUDLabel then return end
                        local c = player.Character
                        local hrp = c and c:FindFirstChild("HumanoidRootPart")
                        local posStr = "No Character"
                        local depthStr = "--"
                        local anchStr = "--"
                        local genStr = "No Gen"
                        if c and hrp then
                            local p = hrp.Position
                            local fy = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(p.X, p.Y + 4, p.Z, nil)) or nil
                            local dBelow = fy and (fy - p.Y) or nil
                            posStr = string.format("(%.0f, %.1f, %.0f)", p.X, p.Y, p.Z)
                            depthStr = dBelow and string.format("%.1f below floor", dBelow) or "N/A"
                            anchStr = string.format("HrpAnch=%s AC=%s (Cnt:%d/%d RB:%d)",
                                tostring(hrp.Anchored),
                                tostring(c:GetAttribute("AC_ServerAnchor")),
                                vdESPState.testAnchorCount or 0,
                                vdESPState.testACAnchorCount or 0,
                                vdESPState.testRollbackCount or 0)
                            local bestPt, bestD = nil, math.huge
                            for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                                if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:FindFirstAncestor("Lobby") then
                                    local d = (p - pt.Position).Magnitude
                                    if d < bestD then
                                        bestD = d
                                        bestPt = pt
                                    end
                                end
                            end
                            if bestPt then
                                local _, prog = isGeneratorCompleted(bestPt)
                                genStr = string.format("D=%.1f (dY=%.1f) %.0f%% Rep=%s Tag=%s",
                                    bestD, bestPt.Position.Y - p.Y, prog or 0,
                                    tostring(c:GetAttribute("isRepairing") == true),
                                    tostring(CollectionService:HasTag(hrp, "doing action")))
                            end
                        end
                        labHUDLabel.Text = string.format(
                            "[VD TEST LAB] %s\nPos: %s | Depth: %s\n%s\nGen: %s\nHonest=%s | Burst: %s",
                            tostring(vdESPState.testLabStatus or "IDLE"),
                            posStr, depthStr, anchStr, genStr,
                            tostring(vdESPState.testHonestAnchorMode == true),
                            tostring(vdESPState.testBurstReport or "None")
                        )
                    end)
                    task.wait(0.15)
                end
                labHUDThread = nil
                destroyLabHUD()
            end)
        end
    })

    V_TestLabSection:Toggle({
        Title = "Strict Server Honesty (No Client Un-Anchor)",
        Description = "When ON, stops local Auto-Unfreeze from hiding server anchors/AC_ServerAnchor so rejections show honestly",
        Default = false,
        Callback = function(v)
            vdESPState.testHonestAnchorMode = v
        end
    })

    V_TestLabSection:Button({
        Title = "Reset Test Counters & Print Snapshot",
        Description = "Zeroes anchor/AC/rollback counters and logs current position & attribute snapshot to F9",
        Callback = function()
            vdESPState.testAnchorCount = 0
            vdESPState.testACAnchorCount = 0
            vdESPState.testRollbackCount = 0
            local c = player.Character
            local hrp = c and c:FindFirstChild("HumanoidRootPart")
            if hrp then
                local fy = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(hrp.Position.X, hrp.Position.Y + 4, hrp.Position.Z, nil)
                print(string.format("[TEST-LAB RESET] Y=%.2f FloorY=%s Anch=%s AC=%s Sprinting=%s",
                    hrp.Position.Y, tostring(fy), tostring(hrp.Anchored), tostring(c:GetAttribute("AC_ServerAnchor")), tostring(c:GetAttribute("Sprinting"))))
            end
            WindUI:Notify({ Title = "Test Lab", Content = "Counters reset to 0!", Duration = 2 })
        end
    })

    local labDisableColEnabled = false
    local labSprintBoostEnabled = false
    local labSpeedboostVal = 1.5
    local labEscapeMethod = "Discrete Underground Hops"
    local labEscapeParam = 17
    local labEscapeDelayMs = 240
    local labEscapeActive = false
    local labEscapeSession = 0

    local function applyLabRemoteFlags(myChar, active)
        pcall(function()
            if labDisableColEnabled then
                if active then fireDisableCollision() else fireEnableCollision() end
            end
            if labSprintBoostEnabled and myChar and myChar.Parent then
                myChar:SetAttribute("Sprinting", active)
                local remotes = getVDRemotes and getVDRemotes()
                if remotes and remotes.Chase and remotes.Chase:FindFirstChild("Runevent") then
                    remotes.Chase.Runevent:FireServer(myChar, active)
                end
                fireChangeAttribute("speedboost", active and labSpeedboostVal or 1)
            end
        end)
    end

    V_TestLabSection:Toggle({
        Title = "Test Remote: Server DisableCollision",
        Description = "Fires Collision.DisableCollision while running Lab Escape/Repair tests to check server acceptance",
        Default = false,
        Callback = function(v)
            labDisableColEnabled = v
            if v then fireDisableCollision() else fireEnableCollision() end
        end
    })

    V_TestLabSection:Toggle({
        Title = "Test Remote: Sprint + Speedboost Sync",
        Description = "Syncs Runevent(true) + ChangeAttribute('speedboost', mult) during Lab travel tests",
        Default = false,
        Callback = function(v)
            labSprintBoostEnabled = v
            local c = player.Character
            if not v and c then
                pcall(function()
                    c:SetAttribute("Sprinting", false)
                    local remotes = getVDRemotes and getVDRemotes()
                    if remotes and remotes.Chase and remotes.Chase:FindFirstChild("Runevent") then
                        remotes.Chase.Runevent:FireServer(c, false)
                    end
                    fireChangeAttribute("speedboost", 1)
                end)
            end
        end
    })

    V_TestLabSection:Slider({
        Title = "Test Lab Speedboost Mult",
        Description = "Speedboost multiplier when Sprint + Speedboost Sync is enabled (1.0 - 2.5)",
        Step = 0.1,
        Value = { Min = 1.0, Max = 2.5, Default = 1.5 },
        Callback = function(val)
            labSpeedboostVal = tonumber(val) or 1.5
        end
    })

    V_TestLabSection:Dropdown({
        Title = "Escape Test Method",
        Description = "Select transport algorithm for the 120-stud underground escape test",
        Values = {
            "Discrete Underground Hops",
            "Smooth Underground Glide",
            "Instant Warps (x3 Burst)",
            "Smooth Surface Sprint",
            "Surface Hops -> Bury At End"
        },
        Value = "Discrete Underground Hops",
        Callback = function(v)
            labEscapeMethod = v
        end
    })

    V_TestLabSection:Slider({
        Title = "Escape Test Hop / Speed",
        Description = "Hop/Warp Size (studs) for Discrete/Warp OR Speed (studs/s) for Smooth modes (5 - 200)",
        Step = 1,
        Value = { Min = 5, Max = 200, Default = 17 },
        Callback = function(val)
            labEscapeParam = tonumber(val) or 17
        end
    })

    V_TestLabSection:Slider({
        Title = "Escape Test Hop Delay (ms)",
        Description = "Delay in milliseconds between discrete hops/warps (30 - 1000 ms, default 240)",
        Step = 10,
        Value = { Min = 30, Max = 1000, Default = 240 },
        Callback = function(val)
            labEscapeDelayMs = tonumber(val) or 240
        end
    })

    V_TestLabSection:Toggle({
        Title = "Run 120-Stud Escape Test",
        Description = "Travels 120 studs using selected Method, Depth & Server Flags and reports real server acceptance",
        Default = false,
        Callback = function(v)
            labEscapeActive = v
            labEscapeSession = labEscapeSession + 1
            local mySess = labEscapeSession
            if not v then
                vdESPState.transitMonitoringAnchor = false
                local c = player.Character
                local hrp = c and c:FindFirstChild("HumanoidRootPart")
                if c and hrp then
                    applyLabRemoteFlags(c, false)
                    local fy = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(hrp.Position.X, hrp.Position.Y + 12, hrp.Position.Z, nil)
                    if fy and hrp.Position.Y < (fy - 0.5) then
                        hrp.CFrame = CFrame.new(hrp.Position.X, fy + 3.2, hrp.Position.Z)
                    end
                    setPartsNoCollide(c, false)
                    if vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, false) end
                end
                vdESPState.testLabStatus = "IDLE"
                return
            end

            task.spawn(function()
                local c = player.Character
                local hrp = c and c:FindFirstChild("HumanoidRootPart")
                local hum = c and c:FindFirstChildOfClass("Humanoid")
                if not c or not hrp or not hum or hum.Health <= 0 then
                    WindUI:Notify({ Title = "Escape Test", Content = "No alive character!", Duration = 2 })
                    return
                end

                local depth = math.clamp(tonumber(vdESPState.testUndergroundDepth) or 7.0, 3.0, 12.0)
                local startPos = hrp.Position
                local startAnchors = vdESPState.testAnchorCount or 0
                local startAC = vdESPState.testACAnchorCount or 0
                local startRB = vdESPState.testRollbackCount or 0

                local dirFlat = nil
                local killer = getKiller and getKiller()
                local kHrp = killer and killer:FindFirstChild("HumanoidRootPart")
                if kHrp and (startPos - kHrp.Position).Magnitude >= 0.5 then
                    dirFlat = Vector3.new(startPos.X - kHrp.Position.X, 0, startPos.Z - kHrp.Position.Z).Unit
                else
                    local cam = workspace.CurrentCamera
                    local lv = cam and cam.CFrame.LookVector or hrp.CFrame.LookVector
                    dirFlat = Vector3.new(lv.X, 0, lv.Z)
                    dirFlat = (dirFlat.Magnitude >= 0.1) and dirFlat.Unit or Vector3.new(0, 0, -1)
                end

                local totalGoalDist = 120.0
                local destXZ = Vector3.new(startPos.X + dirFlat.X * totalGoalDist, 0, startPos.Z + dirFlat.Z * totalGoalDist)
                local initFY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(startPos.X, startPos.Y + 4, startPos.Z, nil)) or (startPos.Y - 3.0)
                local destFY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(destXZ.X, startPos.Y + 8, destXZ.Z, nil)) or initFY

                local isSurfaceOnly = (labEscapeMethod == "Smooth Surface Sprint")
                local isBuryAtEnd = (labEscapeMethod == "Surface Hops -> Bury At End")
                local buryDuringTravel = (not isSurfaceOnly) and (not isBuryAtEnd)

                if vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, true) end
                setPartsNoCollide(c, buryDuringTravel or isSurfaceOnly)
                applyLabRemoteFlags(c, true)
                vdESPState.transitMonitoringAnchor = true

                local startTime = tick()
                local curPos = hrp.Position
                if buryDuringTravel and curPos.Y > (initFY - depth + 0.5) then
                    curPos = Vector3.new(curPos.X, initFY - depth, curPos.Z)
                    hrp.CFrame = CFrame.new(curPos)
                    RunService.Heartbeat:Wait()
                end

                local stepDelay = math.clamp((labEscapeDelayMs or 240) / 1000, 0.03, 1.0)
                local param = math.clamp(labEscapeParam or 17, 5, 200)
                local traveled = 0
                local rollbacks = 0
                local anchoredHit = false
                local methodUsed = labEscapeMethod

                local function checkLabStop()
                    return (not labEscapeActive) or (mySess ~= labEscapeSession) or (not scriptRunning) or (c ~= player.Character) or (not hrp.Parent) or (hum.Health <= 0)
                end

                if methodUsed == "Instant Warps (x3 Burst)" then
                    local stepSize = math.clamp(param, 10, 200)
                    for i = 1, 3 do
                        if checkLabStop() then break end
                        local exp = Vector3.new(startPos.X + dirFlat.X * (stepSize * i), (destFY - depth), startPos.Z + dirFlat.Z * (stepSize * i))
                        hrp.AssemblyLinearVelocity = Vector3.zero
                        hrp.AssemblyAngularVelocity = Vector3.zero
                        hrp.CFrame = CFrame.new(exp)
                        local wEnd = tick() + stepDelay
                        while tick() < wEnd and not checkLabStop() do
                            RunService.Heartbeat:Wait()
                            if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then
                                anchoredHit = true
                            end
                            local hErr = Vector3.new(hrp.Position.X - exp.X, 0, hrp.Position.Z - exp.Z).Magnitude
                            if hErr > 10.5 then
                                rollbacks = rollbacks + 1
                                break
                            end
                        end
                        if anchoredHit then break end
                    end
                    traveled = Vector3.new(hrp.Position.X - startPos.X, 0, hrp.Position.Z - startPos.Z).Magnitude
                elseif methodUsed == "Smooth Underground Glide" or methodUsed == "Smooth Surface Sprint" then
                    local speed = math.clamp(param, 5, 200)
                    local prevExp = hrp.Position
                    while traveled < totalGoalDist and (tick() - startTime) < 18.0 and not checkLabStop() do
                        local dt = RunService.Heartbeat:Wait()
                        if checkLabStop() then break end
                        if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then
                            anchoredHit = true
                            break
                        end
                        local act = hrp.Position
                        if Vector3.new(act.X - prevExp.X, 0, act.Z - prevExp.Z).Magnitude > 10.0 then
                            rollbacks = rollbacks + 1
                            vdESPState.testRollbackCount = (vdESPState.testRollbackCount or 0) + 1
                            break
                        end
                        local step = math.min((dt or 0.016) * speed, totalGoalDist - traveled)
                        local nx = act.X + dirFlat.X * step
                        local nz = act.Z + dirFlat.Z * step
                        local fy = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(nx, initFY + 6.0, nz, nil)) or initFY
                        local ny = isSurfaceOnly and (fy + 3.0) or (fy - depth)
                        local nextP = Vector3.new(nx, ny, nz)
                        hrp.AssemblyLinearVelocity = Vector3.zero
                        hrp.AssemblyAngularVelocity = Vector3.zero
                        hrp.CFrame = CFrame.new(nextP)
                        prevExp = nextP
                        traveled = Vector3.new(nextP.X - startPos.X, 0, nextP.Z - startPos.Z).Magnitude
                    end
                else
                    -- Discrete Underground Hops or Surface Hops -> Bury At End
                    local hopSize = math.clamp(param, 5, 100)
                    while traveled < totalGoalDist and (tick() - startTime) < 18.0 and not checkLabStop() do
                        local cur = hrp.Position
                        local step = math.min(hopSize, totalGoalDist - traveled)
                        local nx = cur.X + dirFlat.X * step
                        local nz = cur.Z + dirFlat.Z * step
                        local fy = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(nx, initFY + 6.0, nz, nil)) or initFY
                        local ny = buryDuringTravel and (fy - depth) or (fy + 3.0)
                        local nextP = Vector3.new(nx, ny, nz)
                        hrp.AssemblyLinearVelocity = Vector3.zero
                        hrp.AssemblyAngularVelocity = Vector3.zero
                        hrp.CFrame = CFrame.new(nextP)
                        local wEnd = tick() + stepDelay
                        local hopFailed = false
                        while tick() < wEnd and not checkLabStop() do
                            RunService.Heartbeat:Wait()
                            if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then
                                anchoredHit = true
                                hopFailed = true
                                break
                            end
                            local act = hrp.Position
                            if Vector3.new(act.X - nextP.X, 0, act.Z - nextP.Z).Magnitude > 10.5 then
                                rollbacks = rollbacks + 1
                                vdESPState.testRollbackCount = (vdESPState.testRollbackCount or 0) + 1
                                hopFailed = true
                                break
                            end
                            if math.abs(act.Y - nextP.Y) > 0.14 then
                                hrp.AssemblyLinearVelocity = Vector3.zero
                                hrp.CFrame = CFrame.new(act.X, nextP.Y, act.Z)
                            end
                        end
                        if hopFailed then break end
                        traveled = Vector3.new(hrp.Position.X - startPos.X, 0, hrp.Position.Z - startPos.Z).Magnitude
                    end
                    if isBuryAtEnd and not anchoredHit and not checkLabStop() then
                        setPartsNoCollide(c, true)
                        local finFY = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(hrp.Position.X, hrp.Position.Y + 4, hrp.Position.Z, nil)) or destFY
                        hrp.CFrame = CFrame.new(hrp.Position.X, finFY - depth, hrp.Position.Z)
                        RunService.Heartbeat:Wait()
                        if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then anchoredHit = true end
                    end
                end

                local elapsed = tick() - startTime
                local finalDist = Vector3.new(hrp.Position.X - startPos.X, 0, hrp.Position.Z - startPos.Z).Magnitude
                local dAnch = (vdESPState.testAnchorCount or 0) - startAnchors
                local dAC = (vdESPState.testACAnchorCount or 0) - startAC
                local dRB = ((vdESPState.testRollbackCount or 0) - startRB) + rollbacks
                local verdict = string.format("%s | Dist=%.0f/120 Time=%.2fs | Anch=%s(%d) AC=%d RB=%d",
                    methodUsed, finalDist, elapsed, tostring(anchoredHit or hrp.Anchored), dAnch, dAC, dRB)
                vdESPState.testLabStatus = (anchoredHit or hrp.Anchored or dRB > 0) and ("FAIL: " .. string.format("%.0fst", finalDist)) or ("PASS: " .. string.format("%.2fs", elapsed))
                print("[TEST-LAB ESCAPE] " .. verdict .. string.format(" | Param=%d Delay=%dms Depth=%.1f DisCol=%s SpdSync=%s", param, labEscapeDelayMs, depth, tostring(labDisableColEnabled), tostring(labSprintBoostEnabled)))
                WindUI:Notify({ Title = "Escape Test Result", Content = verdict, Duration = 5 })

                -- Hold underground cleanly at destination until toggled OFF so Killer POV visibility can also be checked!
                local holdPos = hrp.Position
                while labEscapeActive and mySess == labEscapeSession and scriptRunning and c == player.Character and hrp.Parent and hum.Health > 0 do
                    if not hrp.Anchored and (not vdESPState.testHonestAnchorMode or not anchoredHit) then
                        if math.abs(hrp.Position.Y - holdPos.Y) > 0.25 then
                            hrp.AssemblyLinearVelocity = Vector3.zero
                            hrp.CFrame = CFrame.new(hrp.Position.X, holdPos.Y, hrp.Position.Z)
                        end
                    end
                    RunService.Heartbeat:Wait()
                end
            end)
        end
    })

    local labRepairMode = "Direct Snap Under Gen"
    local labRepairRunning = false

    V_TestLabSection:Dropdown({
        Title = "Repair Test Mode",
        Description = "How Run Gen Repair Test positions you before firing RepairEvent for 5s",
        Values = {
            "Direct Snap Under Gen",
            "Floor-Clamped Point Under Gen",
            "Glide 40 Studs -> Under Gen",
            "Surface Next To Gen (Control)"
        },
        Value = "Direct Snap Under Gen",
        Callback = function(v)
            labRepairMode = v
        end
    })

    V_TestLabSection:Toggle({
        Title = "Run Gen Repair Test (5s)",
        Description = "Tests 5s generator repair with selected Repair Mode & Depth and reports Start% -> End%, Dist & Anchors",
        Default = false,
        Callback = function(v)
            labRepairRunning = v
            if not v then
                vdESPState.transitMonitoringAnchor = false
                vdESPState.testLabStatus = "IDLE"
                return
            end

            task.spawn(function()
                local c = player.Character
                local hrp = c and c:FindFirstChild("HumanoidRootPart")
                local hum = c and c:FindFirstChildOfClass("Humanoid")
                local remotes = getVDRemotes and getVDRemotes()
                if not c or not hrp or not hum or hum.Health <= 0 or not remotes or not remotes.Generator or not remotes.Generator:FindFirstChild("RepairEvent") then
                    WindUI:Notify({ Title = "Gen Repair Test", Content = "Missing character or RepairEvent!", Duration = 3 })
                    labRepairRunning = false
                    return
                end

                local targetPt, targetModel, bestD = nil, nil, math.huge
                for _, pt in ipairs(CollectionService:GetTagged("GeneratorPoint")) do
                    if pt:IsA("BasePart") and pt:IsDescendantOf(workspace) and not pt:FindFirstAncestor("Lobby") then
                        local done = isGeneratorCompleted and isGeneratorCompleted(pt)
                        if not done then
                            local d = (hrp.Position - pt.Position).Magnitude
                            if d < bestD then
                                bestD = d
                                targetPt = pt
                                targetModel = (getGeneratorModel and getGeneratorModel(pt)) or pt.Parent
                            end
                        end
                    end
                end

                if not targetPt then
                    WindUI:Notify({ Title = "Gen Repair Test", Content = "No unfinished generator found!", Duration = 3 })
                    labRepairRunning = false
                    return
                end

                local origCF = hrp.CFrame
                local depth = math.clamp(tonumber(vdESPState.testUndergroundDepth) or 7.0, 3.0, 12.0)
                local _, startProg = isGeneratorCompleted(targetPt)
                startProg = startProg or 0
                local startAnch = vdESPState.testAnchorCount or 0
                local startAC = vdESPState.testACAnchorCount or 0

                if vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, true) end
                local targetPos
                if labRepairMode == "Surface Next To Gen (Control)" then
                    setPartsNoCollide(c, false)
                    targetPos = Vector3.new(targetPt.Position.X, targetPt.Position.Y, targetPt.Position.Z)
                elseif labRepairMode == "Floor-Clamped Point Under Gen" and vdESPState.computeGenUndergroundPoint then
                    setPartsNoCollide(c, true)
                    targetPos = vdESPState.computeGenUndergroundPoint(targetPt, targetModel, depth, nil)
                else
                    setPartsNoCollide(c, true)
                    targetPos = targetPt.Position - Vector3.new(0, depth, 0)
                end

                vdESPState.transitMonitoringAnchor = true
                vdESPState.testLabStatus = "REPAIR TEST: " .. labRepairMode
                if labRepairMode == "Glide 40 Studs -> Under Gen" and vdESPState.microTransitTo then
                    vdESPState.microTransitTo(c, hrp, targetPos, function() return labRepairRunning and scriptRunning end, true, 6.5)
                else
                    hrp.AssemblyLinearVelocity = Vector3.zero
                    hrp.AssemblyAngularVelocity = Vector3.zero
                    hrp.CFrame = CFrame.new(targetPos)
                end

                task.wait(0.15)
                local reqId = HttpService:GenerateGUID(false)
                pcall(function()
                    remotes.Generator.RepairEvent:FireServer(targetPt, true, nil, reqId, c)
                    c:SetAttribute("isRepairing", true)
                end)

                local endTest = tick() + 5.0
                local lastPulse = 0
                while tick() < endTest and labRepairRunning and scriptRunning and c == player.Character and hrp.Parent and hum.Health > 0 do
                    if labRepairMode ~= "Surface Next To Gen (Control)" and not hrp.Anchored then
                        setPartsNoCollide(c, true)
                        hrp.AssemblyLinearVelocity = Vector3.zero
                        hrp.AssemblyAngularVelocity = Vector3.zero
                        hrp.CFrame = CFrame.new(targetPos)
                    end
                    if (tick() - lastPulse) >= 0.35 then
                        lastPulse = tick()
                        pcall(function()
                            remotes.Generator.RepairEvent:FireServer(targetPt, true, nil, reqId, c)
                            if remotes.Generator:FindFirstChild("SkillCheckResultEvent") then
                                local m = resolveGeneratorInstance and resolveGeneratorInstance(targetPt, targetModel) or targetModel
                                remotes.Generator.SkillCheckResultEvent:FireServer("success", 1, m, targetPt, reqId, { player.Name })
                            end
                        end)
                    end
                    RunService.Heartbeat:Wait()
                end

                pcall(function()
                    remotes.Generator.RepairEvent:FireServer(targetPt, false, nil, reqId, c)
                    c:SetAttribute("isRepairing", false)
                end)

                local _, endProg = isGeneratorCompleted(targetPt)
                endProg = endProg or 0
                local dist3d = (hrp.Position - targetPt.Position).Magnitude
                local dAnch = (vdESPState.testAnchorCount or 0) - startAnch
                local dAC = (vdESPState.testACAnchorCount or 0) - startAC
                local repAttr = tostring(c:GetAttribute("isRepairing"))
                local hasTag = tostring(CollectionService:HasTag(hrp, "doing action"))
                local summary = string.format("%s: %.1f%%->%.1f%% (+%.1f%%) | Dist=%.1f Anch=%d AC=%d Rep=%s Tag=%s",
                    labRepairMode, startProg, endProg, endProg - startProg, dist3d, dAnch, dAC, repAttr, hasTag)
                vdESPState.testLabStatus = string.format("GEN +%.1f%% D=%.1f", endProg - startProg, dist3d)
                print("[TEST-LAB REPAIR] " .. summary)
                WindUI:Notify({ Title = "Gen Repair Test Result", Content = summary, Duration = 6 })

                vdESPState.transitMonitoringAnchor = false
                if origCF and not hrp.Anchored then
                    hrp.CFrame = origCF
                end
                setPartsNoCollide(c, false)
                if vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, false) end
                labRepairRunning = false
            end)
        end
    })

    -- ============================================================
    -- BURST TELEPORT CALIBRATION MATRIX (100 / 300 / 500 / 1000 / 2000 MS)
    -- ============================================================
    local burstDelayChoice = "All Delays (Sweep)"
    local burstTestMode = "Find Max Step & Dist (Auto Escalate)"
    local burstTestStep = 25
    local burstTestPlane = "Surface (Safe Floor)"
    local burstTestRunning = false
    local burstTestSession = 0

    V_TestLabSection:Dropdown({
        Title = "Burst Test Delay",
        Description = "Select delay interval(s) between bursts (100, 300, 500, 1000, 2000 ms or All Sweep)",
        Values = {
            "All Delays (Sweep)",
            "100 ms",
            "300 ms",
            "500 ms",
            "1000 ms",
            "2000 ms"
        },
        Value = "All Delays (Sweep)",
        Callback = function(v)
            burstDelayChoice = v
        end
    })

    V_TestLabSection:Dropdown({
        Title = "Burst Test Mode",
        Description = "Auto Escalate discovers max safe single hop & total dist; Fixed Chain repeats slider step size",
        Values = {
            "Find Max Step & Dist (Auto Escalate)",
            "Fixed Step Chain (Use Slider)"
        },
        Value = "Find Max Step & Dist (Auto Escalate)",
        Callback = function(v)
            burstTestMode = v
        end
    })

    V_TestLabSection:Slider({
        Title = "Burst Test Step Size (studs)",
        Description = "Hop distance in studs for Fixed Step Chain mode (10 - 150 studs, default 25)",
        Step = 5,
        Value = { Min = 10, Max = 150, Default = 25 },
        Callback = function(val)
            burstTestStep = tonumber(val) or 25
        end
    })

    V_TestLabSection:Dropdown({
        Title = "Burst Test Plane",
        Description = "Run bursts along open Surface floor or Underground at Test Underground Depth",
        Values = {
            "Surface (Safe Floor)",
            "Underground (Depth Slider)"
        },
        Value = "Surface (Safe Floor)",
        Callback = function(v)
            burstTestPlane = v
        end
    })

    V_TestLabSection:Toggle({
        Title = "Run Burst Distance Test",
        Description = "Tests max safe burst distance & speed per delay (results shown on HUD, Notify & F9)",
        Default = false,
        Callback = function(v)
            burstTestRunning = v
            burstTestSession = burstTestSession + 1
            local mySess = burstTestSession
            if not v then
                vdESPState.transitMonitoringAnchor = false
                local c = player.Character
                setPartsNoCollide(c, false)
                if c and vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, false) end
                vdESPState.testLabStatus = "IDLE"
                return
            end

            task.spawn(function()
                local okRun, errRun = pcall(function()
                    local c = player.Character
                    local hrp = c and c:FindFirstChild("HumanoidRootPart")
                    local hum = c and c:FindFirstChildOfClass("Humanoid")
                    if not c or not hrp or not hum or hum.Health <= 0 then
                        WindUI:Notify({ Title = "Burst Test", Content = "No active character!", Duration = 2 })
                        burstTestRunning = false
                        return
                    end

                    local function isBurstStop()
                        return (not burstTestRunning) or (mySess ~= burstTestSession) or (not scriptRunning) or (c ~= player.Character) or (not hrp.Parent) or (hum.Health <= 0)
                    end

                    local delayMap = {
                        ["100 ms"] = { 100 },
                        ["300 ms"] = { 300 },
                        ["500 ms"] = { 500 },
                        ["1000 ms"] = { 1000 },
                        ["2000 ms"] = { 2000 },
                        ["All Delays (Sweep)"] = { 100, 300, 500, 1000, 2000 }
                    }
                    local delays = delayMap[burstDelayChoice] or { 100, 300, 500, 1000, 2000 }
                    local useUnderground = (burstTestPlane == "Underground (Depth Slider)")
                    local depth = math.clamp(tonumber(vdESPState.testUndergroundDepth) or 7.0, 3.0, 12.0)

                    vdESPState.testLabStatus = "BURST SCANNING..."
                    WindUI:Notify({
                        Title = "Burst Test Started",
                        Content = string.format("%s | %s | %s", tostring(burstDelayChoice), tostring(burstTestMode), tostring(burstTestPlane)),
                        Duration = 2
                    })

                    -- Find clearest open 160-stud horizontal direction over map floor so walls/void don't taint results
                    local originPos = hrp.Position
                    local originCF = hrp.CFrame
                    local rpTest = vdESPState.buildMapRayParams and vdESPState.buildMapRayParams(c)
                    local bestDir, bestClear = Vector3.new(0, 0, -1), -1
                    for idx = 0, 7 do
                        local ang = idx * (math.pi / 4)
                        local d = Vector3.new(math.cos(ang), 0, math.sin(ang))
                        local maxFloorReach = 0
                        for stepProbe = 20, 160, 20 do
                            local px, pz = originPos.X + d.X * stepProbe, originPos.Z + d.Z * stepProbe
                            local fy = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(px, originPos.Y + 12, pz, c)
                            local wallHit = rpTest and workspace:Raycast(originPos + Vector3.new(0, 0.5, 0), d * stepProbe, rpTest) or nil
                            if not fy or (not useUnderground and wallHit and wallHit.Instance and wallHit.Instance.CanCollide) then
                                break
                            end
                            maxFloorReach = stepProbe
                        end
                        if maxFloorReach > bestClear then
                            bestClear = maxFloorReach
                            bestDir = d
                        end
                    end

                    vdESPState.transitMonitoringAnchor = true
                    if vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, true) end
                    setPartsNoCollide(c, useUnderground)

                    local summaryParts = {}
                    local escalateSteps = { 15, 20, 25, 30, 40, 55, 75, 100, 130 }

                    for _, delayMs in ipairs(delays) do
                        if isBurstStop() then break end

                        -- Wait calmly if an earlier server anchor is still active
                        local waitUnlockStart = tick()
                        while (hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil) and (tick() - waitUnlockStart) < 5.0 and not isBurstStop() do
                            vdESPState.testLabStatus = string.format("WAIT COOLDOWN (%dms)", delayMs)
                            task.wait(0.2)
                        end

                        if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then
                            local lockedStr = string.format("%dms:LOCKED(wait cooldown)", delayMs)
                            table.insert(summaryParts, lockedStr)
                            vdESPState.testBurstReport = table.concat(summaryParts, " | ")
                            print("[TEST-LAB BURST] " .. lockedStr)
                        else
                            local seqSteps = {}
                            if burstTestMode == "Fixed Step Chain (Use Slider)" then
                                for k = 1, 8 do seqSteps[k] = math.clamp(burstTestStep or 25, 10, 150) end
                            else
                                for k, sv in ipairs(escalateSteps) do seqSteps[k] = sv end
                            end

                            local basePos = hrp.Position
                            local baseFloor = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(basePos.X, basePos.Y + 8, basePos.Z, c)) or (basePos.Y - 3.0)
                            local maxSafeStep = 0
                            local cumDist = 0
                            local stopReason = "COMPLETE"
                            local stepVecDir = bestDir

                            for hopIdx, stepSize in ipairs(seqSteps) do
                                if isBurstStop() then break end
                                vdESPState.testLabStatus = string.format("BURST %dms #%d (%dst)", delayMs, hopIdx, stepSize)

                                local curP = hrp.Position
                                local nextDistFromBase = cumDist + stepSize
                                local probeY = math.max(baseFloor + 12.0, curP.Y + depth + 12.0)
                                local candX = curP.X + stepVecDir.X * stepSize
                                local candZ = curP.Z + stepVecDir.Z * stepSize
                                local fy = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(candX, probeY, candZ, c)
                                if not fy then
                                    stepVecDir = -stepVecDir
                                    candX = curP.X + stepVecDir.X * stepSize
                                    candZ = curP.Z + stepVecDir.Z * stepSize
                                    fy = (vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(candX, probeY, candZ, c)) or baseFloor
                                end

                                local targetY = useUnderground and (fy - depth) or (fy + 3.0)
                                local targetP = Vector3.new(candX, targetY, candZ)
                                hrp.AssemblyLinearVelocity = Vector3.zero
                                hrp.AssemblyAngularVelocity = Vector3.zero
                                hrp.CFrame = CFrame.new(targetP)

                                -- Observe at least max(delayMs, 220ms) to reliably catch server rollback / AC_ServerAnchor
                                local waitSec = math.max(delayMs / 1000, 0.22)
                                local wEnd = tick() + waitSec
                                local hopFailed = false
                                while tick() < wEnd and not isBurstStop() do
                                    RunService.Heartbeat:Wait()
                                    if hrp.Anchored or c:GetAttribute("AC_ServerAnchor") ~= nil then
                                        stopReason = "ANCHOR@" .. tostring(stepSize)
                                        hopFailed = true
                                        break
                                    end
                                    local act = hrp.Position
                                    if Vector3.new(act.X - targetP.X, 0, act.Z - targetP.Z).Magnitude > 9.5 then
                                        vdESPState.testRollbackCount = (vdESPState.testRollbackCount or 0) + 1
                                        stopReason = "RB@" .. tostring(stepSize)
                                        hopFailed = true
                                        break
                                    end
                                    if math.abs(act.Y - targetP.Y) > 0.25 then
                                        hrp.AssemblyLinearVelocity = Vector3.zero
                                        hrp.CFrame = CFrame.new(act.X, targetP.Y, act.Z)
                                    end
                                end

                                if hopFailed then
                                    break
                                end
                                if stepSize > maxSafeStep then
                                    maxSafeStep = stepSize
                                end
                                cumDist = nextDistFromBase
                            end

                            local effSpeed = (delayMs > 0) and (maxSafeStep / (delayMs / 1000)) or 0
                            local rowStr = string.format("%dms:Step=%d Tot=%d (~%.0f/s %s)", delayMs, maxSafeStep, cumDist, effSpeed, stopReason)
                            table.insert(summaryParts, rowStr)
                            vdESPState.testBurstReport = table.concat(summaryParts, " | ")
                            print("[TEST-LAB BURST] " .. rowStr .. string.format(" | Plane=%s Depth=%.1f", burstTestPlane, depth))
                        end

                        if #delays > 1 then
                            task.wait(2.0)
                        end
                    end

                    local finalReport = table.concat(summaryParts, "\n")
                    vdESPState.testBurstReport = table.concat(summaryParts, " | ")
                    vdESPState.testLabStatus = "BURST DONE"
                    WindUI:Notify({ Title = "Burst Matrix Result", Content = (#summaryParts > 0) and finalReport or "Cancelled", Duration = 8 })

                    if not hrp.Anchored and useUnderground then
                        local finFY = vdESPState.findFloorYBelow and vdESPState.findFloorYBelow(hrp.Position.X, math.max(hrp.Position.Y + depth + 12, hrp.Position.Y + 12), hrp.Position.Z, c)
                        if finFY and hrp.Position.Y < (finFY - 0.5) then
                            hrp.CFrame = CFrame.new(hrp.Position.X, finFY + 3.2, hrp.Position.Z)
                        end
                    elseif not hrp.Anchored and originCF then
                        setPartsNoCollide(c, false)
                    end
                    vdESPState.transitMonitoringAnchor = false
                    setPartsNoCollide(c, false)
                    if vdESPState.setMovementBypass then vdESPState.setMovementBypass(c, false) end
                    burstTestRunning = false
                end)
                if not okRun then
                    vdESPState.transitMonitoringAnchor = false
                    vdESPState.testLabStatus = "BURST ERROR"
                    burstTestRunning = false
                    print("[TEST-LAB BURST ERROR] " .. tostring(errRun))
                    WindUI:Notify({ Title = "Burst Test Error", Content = tostring(errRun), Duration = 5 })
                end
            end)
        end
    })
end)

-- ============================================================
-- NOCLIP SYSTEM (FOR AUTO REPAIR & AUTO CATCH)
-- ============================================================
-- Unified noClipEnabled
local noClipConn

local function updateNoClip(state)
    noClipEnabled = state
    if noClipConn then
        pcall(function() noClipConn:Disconnect() end)
        noClipConn = nil
    end

    local char = player.Character
    if char then
        pcall(function()
            char:SetAttribute("BypassNoclipAntiCheat", state)
            char:SetAttribute("donttrack", state)
            char:SetAttribute("NetTraversalUntil", state and 999999999 or nil)
            if char:GetAttribute("AC_ServerAnchor") ~= nil then
                char:SetAttribute("AC_ServerAnchor", nil)
            end
        end)
    end

    if not state then
        if player.Character then
            for _, part in ipairs(player.Character:GetDescendants()) do
                if part:IsA("BasePart") and part.Name ~= "HumanoidRootPart" then
                    part.CanCollide = true
                end
            end
        end
        return
    end

    noClipConn = RunService.Stepped:Connect(function()
        if not noClipEnabled then return end
        local c = player.Character
        if c then
            pcall(function()
                c:SetAttribute("BypassNoclipAntiCheat", true)
                c:SetAttribute("donttrack", true)
                c:SetAttribute("NetTraversalUntil", 999999999)
                if c:GetAttribute("AC_ServerAnchor") ~= nil then
                    c:SetAttribute("AC_ServerAnchor", nil)
                end
            end)
            for _, part in ipairs(c:GetDescendants()) do
                if part:IsA("BasePart") and part.CanCollide then
                    part.CanCollide = false
                end
            end
        end
    end)
end

V_ObjectiveSection:Toggle({
    Title = "NoClip (Pass Through Walls)",
    Description = "Phases through all map walls, obstacles & doors",
    Default = false,
    Callback = function(v)
        updateNoClip(v)
    end
})

-- ============================================================
-- SERVER REMOTES & ATTRIBUTE EXPLOITS (MECHANICS & COLLISION)
-- ============================================================

end

do
V_ServerRemotesSection = ViolenceTab:Section({
    Title = "Server Remotes & Attribute Exploits"
})

local fireDisableCollision = function() if vdESPState and vdESPState.fireDisableCollision then vdESPState.fireDisableCollision() end end
local fireEnableCollision = function() if vdESPState and vdESPState.fireEnableCollision then vdESPState.fireEnableCollision() end end
local fireChangeAttribute = function(attrName, val) if vdESPState and vdESPState.fireChangeAttribute then vdESPState.fireChangeAttribute(attrName, val) end end

local serverDisableCollisionEnabled = false
local serverCrouchEnabled = false
local serverSpeedboostEnabled = false
local speedboostMultiplier = 2.0
local serverNoStunEnabled = false
local antiCarryEnabled = false
local antiImmobileEnabled = true

-- 1. Server Disable Collision (p_u_310.disableCollisionEvent:FireServer())
V_ServerRemotesSection:Toggle({
    Title = "Server Disable Collision (Ghost Mode)",
    Description = "Fires Collision.DisableCollision to disable character collisions on the server",
    Default = false,
    Callback = function(v)
        serverDisableCollisionEnabled = v
        if v then
            fireDisableCollision()
        else
            if not noClipEnabled then
                fireEnableCollision()
            end
        end
    end
})

V_ServerRemotesSection:Button({
    Title = "⚡ Fire Disable Collision (Once)",
    Description = "Directly invokes p_u_310.disableCollisionEvent:FireServer() once",
    Callback = function()
        fireDisableCollision()
        WindUI:Notify({ Title = "Remote Executed", Content = "Collision.DisableCollision:FireServer() fired!", Duration = 2 })
    end
})

-- 2. Server Stealth Crouch (Crouchingserver)
V_ServerRemotesSection:Toggle({
    Title = "Server Stealth Crouch (Crouchingserver)",
    Description = "Fires Mechanics.ChangeAttribute('Crouchingserver', boolean) for reduced hitbox & stealth",
    Default = false,
    Callback = function(v)
        serverCrouchEnabled = v
        fireChangeAttribute("Crouchingserver", v)
    end
})

-- 3. Server Speedboost (speedboost)
V_ServerRemotesSection:Toggle({
    Title = "Server Speedboost (speedboost)",
    Description = "Fires Mechanics.ChangeAttribute('speedboost', value) to multiply movement speed",
    Default = false,
    Callback = function(v)
        serverSpeedboostEnabled = v
        if v then
            fireChangeAttribute("speedboost", speedboostMultiplier)
        else
            fireChangeAttribute("speedboost", 1)
        end
    end
})

V_ServerRemotesSection:Slider({
    Title = "Speedboost Multiplier",
    Description = "Server-side speed multiplier attribute (1.0x - 5.0x)",
    Step = 0.5,
    Value = {
        Min = 1.0,
        Max = 5.0,
        Default = 2.0,
    },
    Callback = function(val)
        speedboostMultiplier = tonumber(val) or 2.0
        if serverSpeedboostEnabled then
            fireChangeAttribute("speedboost", speedboostMultiplier)
        end
    end
})

-- 4. Server No-Stun (nostun)
V_ServerRemotesSection:Toggle({
    Title = "Server No-Stun (nostun)",
    Description = "Fires Mechanics.ChangeAttribute('nostun', true) to prevent all stun penalties",
    Default = false,
    Callback = function(v)
        serverNoStunEnabled = v
        if v then
            fireChangeAttribute("nostun", true)
            fireChangeAttribute("isStunned", false)
            fireChangeAttribute("IsStunned", false)
            fireChangeAttribute("Stunned", false)
        else
            fireChangeAttribute("nostun", false)
        end
    end
})

-- 5. Anti-Carry / Instant Force Drop (IsCarried)
V_ServerRemotesSection:Toggle({
    Title = "Anti-Carry / Force Drop (IsCarried)",
    Description = "Fires Mechanics.ChangeAttribute('IsCarried', false) to break free from Killer carry instantly",
    Default = false,
    Callback = function(v)
        antiCarryEnabled = v
        if v then
            fireChangeAttribute("IsCarried", false)
            fireChangeAttribute("isCarried", false)
            fireChangeAttribute("BeingCarried", false)
        end
    end
})

V_ServerRemotesSection:Button({
    Title = "⚡ Force Drop / Break Carry Now",
    Description = "Immediately fires ChangeAttribute('IsCarried', false) to escape current carry",
    Callback = function()
        fireChangeAttribute("IsCarried", false)
        fireChangeAttribute("isCarried", false)
        fireChangeAttribute("BeingCarried", false)
        WindUI:Notify({ Title = "Carry Escape Fired", Content = "Fired ChangeAttribute('IsCarried', false)!", Duration = 2 })
    end
})

-- 6. Anti-Immobile / Anti-Root (Immobile)
V_ServerRemotesSection:Toggle({
    Title = "Anti-Immobile / Anti-Root (Anti-Freeze)",
    Description = "Automatically unfreezes movement, un-anchors, and clears locks from rubberbands, traps & hits",
    Default = true,
    Callback = function(v)
        antiImmobileEnabled = v
        if v then
            fireChangeAttribute("Immobile", false)
            fireChangeAttribute("Rooted", false)
            fireChangeAttribute("Trapped", false)
        end
    end
})

V_ServerRemotesSection:Button({
    Title = "⚡ Clear Immobile / Unfreeze Now",
    Description = "Immediately fires ChangeAttribute('Immobile', false) to restore movement",
    Callback = function()
        fireChangeAttribute("Immobile", false)
        fireChangeAttribute("Rooted", false)
        fireChangeAttribute("Trapped", false)
        WindUI:Notify({ Title = "Movement Unlocked", Content = "Fired ChangeAttribute('Immobile', false)!", Duration = 2 })
    end
})

-- Continuous Server Attribute & Collision Maintenance Loop (Sleeps cleanly when idle / in Lobby)
task.spawn(function()
    while scriptRunning do
        local anyEnabled = serverDisableCollisionEnabled
            or serverCrouchEnabled
            or serverSpeedboostEnabled
            or serverNoStunEnabled
            or antiCarryEnabled
            or antiImmobileEnabled
        if not anyEnabled or (vdESPState and ((vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()))) then
            task.wait(0.60)
        else
            pcall(function()
                local myChar = player.Character
                if not myChar then return end

                -- 1. Server collision maintenance (strictly manual toggle)
                if serverDisableCollisionEnabled then
                    fireDisableCollision()
                end

                -- 2. Server Crouch maintenance
                if serverCrouchEnabled then
                    if myChar:GetAttribute("Crouchingserver") ~= true then
                        fireChangeAttribute("Crouchingserver", true)
                    end
                end

                -- 3. Speedboost maintenance
                if serverSpeedboostEnabled then
                    local currentBoost = myChar:GetAttribute("speedboost")
                    if currentBoost ~= speedboostMultiplier then
                        fireChangeAttribute("speedboost", speedboostMultiplier)
                    end
                end

                -- 4. No-Stun maintenance
                if serverNoStunEnabled then
                    if myChar:GetAttribute("nostun") ~= true then
                        fireChangeAttribute("nostun", true)
                    end
                    if myChar:GetAttribute("isStunned") == true or myChar:GetAttribute("IsStunned") == true or myChar:GetAttribute("Stunned") == true then
                        fireChangeAttribute("isStunned", false)
                        fireChangeAttribute("IsStunned", false)
                        fireChangeAttribute("Stunned", false)
                        fireChangeAttribute("nostun", true)
                    end
                end

                -- 5. Anti-Carry maintenance
                if antiCarryEnabled then
                    if myChar:GetAttribute("IsCarried") == true or myChar:GetAttribute("isCarried") == true or myChar:GetAttribute("BeingCarried") == true then
                        fireChangeAttribute("IsCarried", false)
                        fireChangeAttribute("isCarried", false)
                        fireChangeAttribute("BeingCarried", false)
                    end
                end

                -- 6. Anti-Immobile / Anti-Root maintenance (never fire when chained, hooked, or carried)
                local isCapturedNow = (isCharacterHooked and isCharacterHooked(myChar))
                    or (vdESPState and vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(myChar))
                    or myChar:GetAttribute("IsHooked") == true
                    or myChar:GetAttribute("IsCarried") == true
                    or myChar:GetAttribute("BeingCarried") == true
                if antiImmobileEnabled and not isCapturedNow then
                    if myChar:GetAttribute("Immobile") == true or myChar:GetAttribute("Rooted") == true or myChar:GetAttribute("Trapped") == true then
                        fireChangeAttribute("Immobile", false)
                        fireChangeAttribute("Rooted", false)
                        fireChangeAttribute("Trapped", false)
                    end
                end
            end)
            task.wait(0.25)
        end
    end
end)

-- ============================================================
-- HIGH-FREQUENCY INSTANT ANTI-STUCK & MOVEMENT RECOVERY ENGINE
-- ============================================================
local lastServerUnfreezeTick = 0

local function performInstantUnfreeze()
    if not scriptRunning then return end
    local char = player.Character
    if not char then return end
    local hum = char:FindFirstChildOfClass("Humanoid")
    local hrp = char:FindFirstChild("HumanoidRootPart")
    if not hum or not hrp or hum.Health <= 0 then return end

    -- Ultra-fast O(1) short-circuit: exit immediately when character has zero anchor/root/velocity freeze flags
    local hasFreezeFlag = hrp.Anchored
        or char:GetAttribute("AC_ServerAnchor") ~= nil
        or char:GetAttribute("Rooted") == true
        or char:GetAttribute("Immobile") == true
        or char:GetAttribute("MovementLocked") == true
        or char:GetAttribute("Trapped") == true
        or char:GetAttribute("cantupdatespeed") == true
        or (hum.Health > 50 and (hum.PlatformStand or hum.Sit or hum.WalkSpeed < 8))
    if not hasFreezeFlag then
        local exGlidingFast = vdESPState and (vdESPState.autoFleeBlocking or vdESPState.fleeKnockEXBlocking)
        if exGlidingFast or hum.MoveDirection.Magnitude <= 0.05 then
            return
        end
        local hv = Vector3.new(hrp.AssemblyLinearVelocity.X, 0, hrp.AssemblyLinearVelocity.Z)
        if hv.Magnitude >= 0.25 then
            return
        end
    end

    if vdESPState and ((vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro())) then return end

    -- Safe exclusions: Never interfere if character is actively chained, on a meat hook, or carried by killer
    local isHooked = (isCharacterHooked and isCharacterHooked(char))
        or char:GetAttribute("IsHooked") == true
        or (char:GetAttribute("HookedProgress") ~= nil and char:GetAttribute("HookedProgress") > 0)
    local isCarried = char:GetAttribute("IsCarried") == true or char:GetAttribute("BeingCarried") == true or char:GetAttribute("IsCarrying") == true
    local isCaptured = vdESPState and vdESPState.isLocalCaptured and vdESPState.isLocalCaptured(char)
    if isHooked or isCarried or isCaptured then return end

    -- 1. Anti-Anchor: Record server anchor & leave HRP untouched during EX transit sync monitoring or Honest Test mode
    if hrp.Anchored then
        if vdESPState then
            vdESPState.lastServerAnchorTick = tick()
            vdESPState.testAnchorCount = (vdESPState.testAnchorCount or 0) + 1
            if vdESPState.transitMonitoringAnchor or vdESPState.testHonestAnchorMode then return end
        end
        hrp.Anchored = false
    end

    -- 2. Clear server anti-cheat anchor attribute immediately (unless EX transit monitoring or Honest Test mode)
    if char:GetAttribute("AC_ServerAnchor") ~= nil then
        if vdESPState then
            vdESPState.lastACAnchorTick = tick()
            vdESPState.lastServerAnchorTick = tick()
            vdESPState.testACAnchorCount = (vdESPState.testACAnchorCount or 0) + 1
            if vdESPState.transitMonitoringAnchor or vdESPState.testHonestAnchorMode then return end
        end
        pcall(function() char:SetAttribute("AC_ServerAnchor", nil) end)
    end

    -- 3. Clear all immobilizing / rooting / movement-locking attributes immediately
    local attributesCleared = false
    if char:GetAttribute("Rooted") == true then
        pcall(function() char:SetAttribute("Rooted", false) end)
        attributesCleared = true
    end
    if char:GetAttribute("Immobile") == true then
        pcall(function() char:SetAttribute("Immobile", false) end)
        attributesCleared = true
    end
    if char:GetAttribute("MovementLocked") == true then
        pcall(function() char:SetAttribute("MovementLocked", false) end)
        attributesCleared = true
    end
    if char:GetAttribute("Trapped") == true then
        pcall(function() char:SetAttribute("Trapped", false) end)
        attributesCleared = true
    end
    if char:GetAttribute("cantupdatespeed") == true then
        pcall(function() char:SetAttribute("cantupdatespeed", false) end)
        attributesCleared = true
    end

    -- Server sync: fire remote to clear server-authoritative locks if flagged
    if attributesCleared and antiImmobileEnabled and (os.clock() - lastServerUnfreezeTick >= 0.15) then
        lastServerUnfreezeTick = os.clock()
        pcall(function()
            fireChangeAttribute("Rooted", false)
            fireChangeAttribute("Immobile", false)
            fireChangeAttribute("Trapped", false)
        end)
    end

    -- 4. Instant WalkSpeed & Mobility Unfreeze (for healthy character)
    if hum.Health > 50 then
        -- Clear ragdoll / falling disable flags
        if hum.PlatformStand then
            hum.PlatformStand = false
        end
        if hum.Sit then
            hum.Sit = false
        end

        -- Calculate desired movement speed (fast Team/Tag/Attr check; no per-frame GetDescendants)
        local targetBaseSpeed = 10
        if (vdESPState and vdESPState.isActualKillerFast and vdESPState.isActualKillerFast()) then
            targetBaseSpeed = tonumber(char:GetAttribute("Speed")) or 14
        else
            local isSprinting = char:GetAttribute("Sprinting") == true
            if isSprinting then
                targetBaseSpeed = 16
            end
        end
        if serverSpeedboostEnabled and speedboostMultiplier > 1 then
            targetBaseSpeed = targetBaseSpeed * speedboostMultiplier
        end

        -- If WalkSpeed is locked at 0 or suppressed following rubberband rollback:
        if hum.WalkSpeed < 8 then
            hum.WalkSpeed = targetBaseSpeed
        end

        -- 5. Physics Inertia & Velocity Unstick:
        -- Following a server CFrame snapback, AssemblyLinearVelocity is pinned to zero,
        -- creating a multi-second physics dead-zone. Re-inject directional momentum if user is moving.
        local exGliding = vdESPState and (vdESPState.autoFleeBlocking or vdESPState.fleeKnockEXBlocking)
        if not exGliding and hum.MoveDirection.Magnitude > 0.05 then
            local horizVel = Vector3.new(hrp.AssemblyLinearVelocity.X, 0, hrp.AssemblyLinearVelocity.Z)
            if horizVel.Magnitude < 0.25 then
                hrp.AssemblyLinearVelocity = Vector3.new(
                    hum.MoveDirection.X * hum.WalkSpeed,
                    hrp.AssemblyLinearVelocity.Y,
                    hum.MoveDirection.Z * hum.WalkSpeed
                )
            end
        end
    end
end

-- Connect once post-simulation on Heartbeat (GetAttributeChangedSignal handles zero-latency attr recovery)
RunService.Heartbeat:Connect(function()
    if scriptRunning then
        pcall(performInstantUnfreeze)
    end
end)

-- Dynamic Attribute Listeners for Zero-Latency Trigger
local function bindCharacterUnfreezeListeners(char)
    if not char then return end
    if vdESPState then
        vdESPState._loadingCacheExp = 0
        vdESPState.roleCacheExp = 0
    end
    for _, readyAttr in ipairs({ "RoundScriptsActive", "RankedIntroComplete" }) do
        pcall(function()
            char:GetAttributeChangedSignal(readyAttr):Connect(function()
                if vdESPState then
                    vdESPState._loadingCacheExp = 0
                    vdESPState.roleCacheExp = 0
                end
            end)
        end)
    end
    local unfreezeAttrs = { "Rooted", "Immobile", "MovementLocked", "Trapped", "AC_ServerAnchor", "cantupdatespeed" }
    for _, attrName in ipairs(unfreezeAttrs) do
        pcall(function()
            char:GetAttributeChangedSignal(attrName):Connect(function()
                if attrName == "AC_ServerAnchor" and char:GetAttribute("AC_ServerAnchor") ~= nil and vdESPState then
                    vdESPState.lastACAnchorTick = tick()
                    vdESPState.lastServerAnchorTick = tick()
                end
                if scriptRunning then
                    performInstantUnfreeze()
                end
            end)
        end)
    end
end

-- Bind for current character and future respawns
if player.Character then
    bindCharacterUnfreezeListeners(player.Character)
end

player.CharacterAdded:Connect(function(newChar)
    task.wait(0.2)
    bindCharacterUnfreezeListeners(newChar)
end)

-- ============================================================
-- KILLER AUTOMATION (AUTO CATCH, STANDALONE AIM/HIT & AUTO HOOK)
-- ============================================================

end

do
V_KillerSection = ViolenceTab:Section({
    Title = "Killer Automation (Catch, Hit & Hook)",
    Opened = true
})

-- Unified Killer Automation states (referencing top-level variables)
autoCatchEnabled = false
autoAimSurvivorEnabled = false
autoHitSurvivorEnabled = false
autoHookSurvivorEnabled = false
local isHookActionActive = false
local killerTravelMode = "Instant Teleport"
local hitReachDistance = 10
local lastKillerHitTime = 0
local currentKillerTarget = nil
local killerAimConn = nil
local catchBotsIgnoredActive = false
local killerSafeTeleportStep = 3.5
local EX_MAX_TARGET_DISTANCE = 700
local VirtualInputManager = nil
pcall(function() VirtualInputManager = game:GetService("VirtualInputManager") end)

-- (Helpers isKillerCarrying, isKillerStunnedOrLocked, and isSurvivorParryingOrShielded defined globally at top)

-- Validates that target is an active upright Survivor (EXCLUDES Killer, Lobby players, knocked down, hooked & carried)
local function isSurvivorValidTarget(c)
    if not c or not c.Parent then return false end
    if c == player.Character then return false end
    
    local hrp = c:FindFirstChild("HumanoidRootPart")
    if not hrp then return false end

    -- Exclude Dead, Sacrificed, Escaped
    if c:GetAttribute("IsDead") == true or c:GetAttribute("Sacrificed") == true or c:GetAttribute("Escaped") == true or c:GetAttribute("HasEscaped") == true then
        return false
    end
    local plr = Players:GetPlayerFromCharacter(c)
    if plr and (plr:GetAttribute("IsDead") == true or plr:GetAttribute("Sacrificed") == true or plr:GetAttribute("Escaped") == true or plr:GetAttribute("HasEscaped") == true) then
        return false
    end

    -- Exclude Lobby/Spectating
    if isEntityInLobbyOrSpectating(c, plr) then
        return false
    end

    -- Exclude Knocked Down / Downed survivors
    if isCharacterKnocked(c) then return false end

    -- Exclude Hooked survivors
    if isCharacterHooked(c) then return false end

    -- Exclude Carried survivors
    local isCarried = c:GetAttribute("IsCarried") == true
        or c:GetAttribute("isCarried") == true
        or c:GetAttribute("BeingCarried") == true
        or c:FindFirstChild("Carried") ~= nil
    if isCarried then return false end

    -- In 1v4 match: if local player is Killer or killer automation is active, every other upright alive character is a Survivor!
    if autoCatchEnabled or autoCatchEXEnabled or autoAimSurvivorEnabled or autoHitSurvivorEnabled or autoHookSurvivorEnabled or (isPlayerKiller and isPlayerKiller()) then
        return true
    end

    if not isCharacterSurvivor(c, plr) then return false end
    if isCharacterKiller(c, plr) or c == getKiller() then return false end

    return true
end

-- Validates that target is a Downed/Knocked Survivor eligible for pickup & hooking
local function isSurvivorDowned(c)
    if not c or not c.Parent then return false end
    if c == player.Character then return false end
    
    local hrp = c:FindFirstChild("HumanoidRootPart")
    if not hrp then return false end

    -- Exclude Dead, Sacrificed, Escaped
    if c:GetAttribute("IsDead") == true or c:GetAttribute("Sacrificed") == true or c:GetAttribute("Escaped") == true or c:GetAttribute("HasEscaped") == true then
        return false
    end
    local plr = Players:GetPlayerFromCharacter(c)
    if plr and (plr:GetAttribute("IsDead") == true or plr:GetAttribute("Sacrificed") == true or plr:GetAttribute("Escaped") == true or plr:GetAttribute("HasEscaped") == true) then
        return false
    end

    -- Exclude Lobby/Spectating
    if isEntityInLobbyOrSpectating(c, plr) then return false end

    -- Exclude Hooked survivors
    if isCharacterHooked(c) then return false end

    -- Exclude Carried survivors
    local isCarried = c:GetAttribute("IsCarried") == true
        or c:GetAttribute("isCarried") == true
        or c:GetAttribute("BeingCarried") == true
        or c:FindFirstChild("Carried") ~= nil
    if isCarried then return false end

    -- Exclude Killer
    if not (autoCatchEnabled or autoCatchEXEnabled or autoAimSurvivorEnabled or autoHitSurvivorEnabled or autoHookSurvivorEnabled or (isPlayerKiller and isPlayerKiller())) then
        if isCharacterKiller(c, plr) or c == getKiller() then return false end
    end

    return isCharacterKnocked(c)
end

-- Detects whether a character model is an AI bot / NPC / dummy / clone rather than a human player
local function isSurvivorBot(c)
    if not c or not c.Parent then return false end
    local plr = Players:GetPlayerFromCharacter(c)
    if not plr then
        return true
    end
    if c:GetAttribute("IsBot") == true
        or c:GetAttribute("isBot") == true
        or c:GetAttribute("Bot") == true
        or c:GetAttribute("IsNPC") == true
        or c:GetAttribute("IsClone") == true
        or c:GetAttribute("Clone") == true
        or plr:GetAttribute("IsBot") == true
        or plr:GetAttribute("Bot") == true then
        return true
    end
    if CollectionService then
        for _, tag in ipairs({ "Bot", "NPC", "SurvivorBot", "CarryTestDummy", "ShadowClone", "Clone" }) do
            if CollectionService:HasTag(c, tag) then
                return true
            end
        end
    end
    return false
end

-- Collects all unique candidate character models across ESP tracker, Players, workspace, and tags
local function collectSurvivorCandidateModels(myChar)
    local candidateModels = {}
    local seen = {}

    local function tryAdd(obj)
        if obj and obj.Parent and obj:IsA("Model") and obj ~= myChar and not seen[obj] then
            seen[obj] = true
            table.insert(candidateModels, obj)
        end
    end

    -- 1. Check all survivors currently tracked by ESP
    if trackedSurvivors then
        for c, _ in pairs(trackedSurvivors) do
            tryAdd(c)
        end
    end

    -- 2. Check Players
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character then
            tryAdd(plr.Character)
        end
    end

    -- 3. Check workspace subfolders & workspace children for bot/NPC survivors
    local searchContainers = { workspace }
    for _, fName in ipairs({ "Bots", "NPCs", "Survivors", "Players", "Characters", "Match", "Entities", "Map" }) do
        local folder = workspace:FindFirstChild(fName)
        if folder and (folder:IsA("Folder") or folder:IsA("Model")) then
            table.insert(searchContainers, folder)
        end
    end

    for _, container in ipairs(searchContainers) do
        for _, obj in ipairs(container:GetChildren()) do
            if obj:IsA("Model") then
                tryAdd(obj)
            end
        end
    end

    -- 4. Check CollectionService tags for survivors / bots
    if CollectionService then
        for _, tag in ipairs({ "Survivor", "Survivors", "Bot", "NPC", "SurvivorBot", "CarryTestDummy" }) do
            for _, obj in ipairs(CollectionService:GetTagged(tag)) do
                tryAdd(obj)
            end
        end
    end

    return candidateModels
end

-- Checks if Auto Catch detects >= 5 active match targets where at least one is a bot (and real players exist)
local function evaluateCatchBotIgnore(myChar, maxDist)
    local totalCount = 0
    local botCount = 0
    local humanCount = 0
    local killerChar = (not (isPlayerKiller and isPlayerKiller())) and (getKiller and getKiller()) or nil
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")

    for _, c in ipairs(collectSurvivorCandidateModels(myChar)) do
        if c ~= myChar and c ~= killerChar then
            local hrp = c:FindFirstChild("HumanoidRootPart")
            local hum = c:FindFirstChildOfClass("Humanoid")
            if hrp and hum and hum.Health > 0 then
                local withinDist = (not maxDist) or (not myHrp) or ((myHrp.Position - hrp.Position).Magnitude < maxDist)
                local plr = Players:GetPlayerFromCharacter(c)
                if withinDist and not isEntityInLobbyOrSpectating(c, plr) then
                    totalCount = totalCount + 1
                    if isSurvivorBot(c) then
                        botCount = botCount + 1
                    else
                        humanCount = humanCount + 1
                    end
                end
            end
        end
    end

    local shouldIgnore = (totalCount >= 5) and (botCount >= 1) and (humanCount >= 1)
    return shouldIgnore, totalCount, botCount, humanCount
end

local function findNearestSurvivor(ignoreBots, maxDist)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return nil end

    local bestTarget = nil
    local bestDist = math.huge

    for _, c in ipairs(collectSurvivorCandidateModels(myChar)) do
        if not (ignoreBots and isSurvivorBot(c)) and isSurvivorValidTarget(c) then
            local hrp = c:FindFirstChild("HumanoidRootPart")
            if hrp then
                local dist = (myHrp.Position - hrp.Position).Magnitude
                if (not maxDist or dist < maxDist) and dist < bestDist then
                    bestDist = dist
                    bestTarget = c
                end
            end
        end
    end

    return bestTarget, bestDist
end

-- Locates nearest downed/knocked survivor awaiting carry/hook
local function findNearestDownedSurvivor(ignoreBots, maxDist)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return nil end

    local bestDowned = nil
    local bestDist = math.huge

    for _, c in ipairs(collectSurvivorCandidateModels(myChar)) do
        if not (ignoreBots and isSurvivorBot(c)) and isSurvivorDowned(c) then
            local hrp = c:FindFirstChild("HumanoidRootPart")
            if hrp then
                local dist = (myHrp.Position - hrp.Position).Magnitude
                if (not maxDist or dist < maxDist) and dist < bestDist then
                    bestDist = dist
                    bestDowned = c
                end
            end
        end
    end

    return bestDowned, bestDist
end

-- Shared hook discovery helper (checkSabotaged=false for exact v1.02 Standard behavior; true for EX)
local function findNearestAvailableHookCore(checkSabotaged)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return nil end

    local bestHook = nil
    local bestDist = math.huge
    local candidates = {}

    -- 1. Direct authoritative check in workspace.Map.Hooks (as verified in Cobalt network captures)
    local mapFolder = workspace:FindFirstChild("Map") or workspace:FindFirstChild("map")
    local hooksFolder = mapFolder and (mapFolder:FindFirstChild("Hooks") or mapFolder:FindFirstChild("hooks"))
        or workspace:FindFirstChild("Hooks") or workspace:FindFirstChild("hooks")
    if hooksFolder then
        for _, hookModel in ipairs(hooksFolder:GetChildren()) do
            local hp = hookModel:FindFirstChild("HookPoint") or hookModel:FindFirstChildWhichIsA("BasePart")
            if hp and hp:IsA("BasePart") then
                table.insert(candidates, hp)
            end
        end
    end

    -- 2. CollectionService tagged HookPoint (from the dump.lua)
    if #candidates == 0 and CollectionService then
        for _, p in ipairs(CollectionService:GetTagged("HookPoint")) do
            if p:IsA("BasePart") then
                table.insert(candidates, p)
            end
        end
    end

    -- 3 & 4. Combined workspace fallback (only when hooksFolder/tags empty, throttled on Lobby)
    if #candidates == 0 then
        local mapRoot = mapFolder or workspace
        for _, obj in ipairs(mapRoot:GetDescendants()) do
            if obj:IsA("BasePart") and (obj.Name == "HookPoint" or (obj.Name:lower():find("hook") and obj.Name:lower():find("point"))) then
                table.insert(candidates, obj)
            elseif obj:IsA("Model") and obj.Name:lower():find("hook") and not obj:FindFirstChildOfClass("Humanoid") then
                local p = obj:FindFirstChild("HookPoint") or obj:FindFirstChild("HitBox") or obj.PrimaryPart
                if p and p:IsA("BasePart") then
                    table.insert(candidates, p)
                end
            end
        end
    end

    for _, hookPart in ipairs(candidates) do
        if hookPart and hookPart.Parent and not hookPart:IsDescendantOf(myChar) then
            local isOccupied = false

            -- Check if hook is tagged or attributed as occupied
            if CollectionService and (CollectionService:HasTag(hookPart, "doing action") or CollectionService:HasTag(hookPart, "Occupied")) then
                isOccupied = true
            end
            if hookPart:GetAttribute("Occupied") == true or (hookPart.Parent and hookPart.Parent:GetAttribute("Occupied") == true) then
                isOccupied = true
            end
            if hookPart:GetAttribute("IsHooked") == true or (hookPart.Parent and hookPart.Parent:GetAttribute("IsHooked") == true) then
                isOccupied = true
            end
            if checkSabotaged then
                if CollectionService and CollectionService:HasTag(hookPart, "Broken") then
                    isOccupied = true
                end
                if hookPart:GetAttribute("Broken") == true or hookPart:GetAttribute("Sabotaged") == true
                    or (hookPart.Parent and (hookPart.Parent:GetAttribute("Broken") == true or hookPart.Parent:GetAttribute("Sabotaged") == true)) then
                    isOccupied = true
                end
            end

            -- Check if any survivor (player or bot) is currently attached to this hook (within 5.5 studs)
            if not isOccupied then
                if trackedSurvivors then
                    for sChar, _ in pairs(trackedSurvivors) do
                        if sChar and sChar.Parent and sChar ~= myChar and isCharacterHooked(sChar) then
                            local sHrp = sChar:FindFirstChild("HumanoidRootPart")
                            if sHrp and (sHrp.Position - hookPart.Position).Magnitude <= 5.5 then
                                isOccupied = true
                                break
                            end
                        end
                    end
                end
                if not isOccupied then
                    for _, plr in ipairs(Players:GetPlayers()) do
                        local sChar = plr.Character
                        if sChar and sChar ~= myChar and isCharacterHooked(sChar) then
                            local sHrp = sChar:FindFirstChild("HumanoidRootPart")
                            if sHrp and (sHrp.Position - hookPart.Position).Magnitude <= 5.5 then
                                isOccupied = true
                                break
                            end
                        end
                    end
                end
            end

            if not isOccupied then
                local dist = (myHrp.Position - hookPart.Position).Magnitude
                if dist < bestDist then
                    bestDist = dist
                    bestHook = hookPart
                end
            end
        end
    end

    return bestHook, bestDist
end

-- Locates nearest unoccupied meat hook in the map (Standard v1.02)
local function findNearestAvailableHook()
    return findNearestAvailableHookCore(false)
end

-- Locates nearest unoccupied & unbroken meat hook (Auto Catch EX)
local function findNearestAvailableHookEX()
    return findNearestAvailableHookCore(true)
end

-- Calculates authoritative ground-level CFrame facing the hook (Standard v1.02)
local function getHookStandCFrame(hookPart)
    local hookModel = hookPart:FindFirstAncestorOfClass("Model") or hookPart.Parent
    local baseCF = hookPart.CFrame
    if hookModel and hookModel.PrimaryPart then
        baseCF = hookModel.PrimaryPart.CFrame
    end

    -- Determine ground level below hookPart via raycast
    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    local filterList = { hookModel }
    if player.Character then table.insert(filterList, player.Character) end
    rayParams.FilterDescendantsInstances = filterList

    local groundHit = workspace:Raycast(hookPart.Position, Vector3.new(0, -25, 0), rayParams)
    local groundY = groundHit and groundHit.Position.Y or (hookPart.Position.Y - 5.5)

    -- Stand on ground 2.2 studs in front of hook facing it
    local forwardDir = baseCF.LookVector
    if forwardDir.Magnitude < 0.1 then
        forwardDir = Vector3.new(0, 0, 1)
    end
    local standPos = Vector3.new(hookPart.Position.X, groundY + 3.0, hookPart.Position.Z) + (forwardDir * 2.2)
    local lookTarget = Vector3.new(hookPart.Position.X, standPos.Y, hookPart.Position.Z)
    return CFrame.lookAt(standPos, lookTarget)
end

-- Calculates unobstructed ground-level CFrame facing the hook (Auto Catch EX)
local function getHookStandCFrameEX(hookPart)
    local hookModel = hookPart:FindFirstAncestorOfClass("Model") or hookPart.Parent
    local baseCF = hookPart.CFrame
    if hookModel and hookModel.PrimaryPart then
        baseCF = hookModel.PrimaryPart.CFrame
    end

    -- Determine ground level below hookPart via raycast (ignoring non-solid trigger volumes)
    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    rayParams.RespectCanCollide = true
    local filterList = {}
    if hookModel then table.insert(filterList, hookModel) end
    if player.Character then table.insert(filterList, player.Character) end
    rayParams.FilterDescendantsInstances = filterList

    local groundHit = workspace:Raycast(hookPart.Position, Vector3.new(0, -25, 0), rayParams)
    local groundY = groundHit and groundHit.Position.Y or (hookPart.Position.Y - 5.5)

    local forwardDir = Vector3.new(baseCF.LookVector.X, 0, baseCF.LookVector.Z)
    forwardDir = (forwardDir.Magnitude > 0.1) and forwardDir.Unit or Vector3.new(0, 0, 1)
    local rightDir = Vector3.new(-forwardDir.Z, 0, forwardDir.X)

    local origin = Vector3.new(hookPart.Position.X, groundY + 2.9, hookPart.Position.Z)
    local standPos = origin + (forwardDir * 2.0)
    for _, dir in ipairs({ forwardDir, -forwardDir, rightDir, -rightDir }) do
        local wallCheck = workspace:Raycast(origin, dir * 2.3, rayParams)
        if not wallCheck then
            standPos = origin + (dir * 2.0)
            break
        end
    end

    local lookTarget = Vector3.new(hookPart.Position.X, standPos.Y, hookPart.Position.Z)
    return CFrame.lookAt(standPos, lookTarget)
end

-- Strict knockdown validator for EX target locking (ignores transient <=50 HP stumbles/PlatformStand)
local function isEXTargetTrulyKnocked(char)
    if not char or not char.Parent then return false end
    if char:GetAttribute("Knocked") == true or char:GetAttribute("isKnocked") == true
        or char:GetAttribute("Downed") == true or char:GetAttribute("isDowned") == true
        or char:GetAttribute("Down") == true or char:GetAttribute("Crawling") == true
        or char:GetAttribute("BleedingOut") == true then
        return true
    end
    if CollectionService and (CollectionService:HasTag(char, "Knocked") or CollectionService:HasTag(char, "Downed")) then
        return true
    end
    local kChild = char:FindFirstChild("Knocked") or char:FindFirstChild("Downed") or char:FindFirstChild("downed")
    if kChild and kChild:IsA("BoolValue") and kChild.Value == true then
        return true
    end
    local hum = char:FindFirstChildOfClass("Humanoid")
    if hum and hum.Health > 0 and hum.Health <= 20 then
        return true
    end
    return false
end

-- Strict out-of-play check for EX target locking (hooked, carried, dead, escaped, lobby, or >= 700 studs away)
local function isEXTargetOutOfPlay(char, killerHrp)
    if not char or not char.Parent then return true end
    if char == player.Character then return true end
    local tHrp = char:FindFirstChild("HumanoidRootPart")
    if not tHrp then return true end

    local kHrp = killerHrp or (player.Character and player.Character:FindFirstChild("HumanoidRootPart"))
    if kHrp and (kHrp.Position - tHrp.Position).Magnitude >= EX_MAX_TARGET_DISTANCE then
        return true
    end

    if char:GetAttribute("IsDead") == true or char:GetAttribute("Sacrificed") == true
        or char:GetAttribute("Escaped") == true or char:GetAttribute("HasEscaped") == true then
        return true
    end
    local plr = Players:GetPlayerFromCharacter(char)
    if plr and (plr:GetAttribute("IsDead") == true or plr:GetAttribute("Sacrificed") == true
        or plr:GetAttribute("Escaped") == true or plr:GetAttribute("HasEscaped") == true) then
        return true
    end
    if isEntityInLobbyOrSpectating(char, plr) then
        return true
    end
    if isCharacterHooked(char) then
        return true
    end
    if char:GetAttribute("IsCarried") == true or char:GetAttribute("isCarried") == true
        or char:GetAttribute("BeingCarried") == true or char:FindFirstChild("Carried") ~= nil then
        return true
    end
    local hum = char:FindFirstChildOfClass("Humanoid")
    if hum and hum.Health <= 0 then
        return true
    end
    return false
end

-- Suppresses KillerCollider & torso collision during EX overlap so survivors cannot bounce the Killer away
local function setKillerChaseCollision(myChar, enabled)
    if not myChar then return end
    pcall(function()
        for _, obj in ipairs(myChar:GetChildren()) do
            if obj:IsA("BasePart") then
                local n = obj.Name
                if n == "KillerCollider" or n == "Torso" or n == "UpperTorso" or n == "LowerTorso" then
                    obj.CanCollide = enabled
                end
            end
        end
    end)
end

-- Cached unobstructed stand offset for stationary survivors (eliminates wall/generator occlusion misses)
local cachedClearTarget = nil
local cachedClearPos = nil
local cachedClearAngleIdx = -1
local cachedClearOffset = nil

local function getClearStationaryOffset(myChar, targetChar, sHrp, angleIdx)
    local idx = tonumber(angleIdx) or 0
    if cachedClearTarget == targetChar
        and cachedClearAngleIdx == idx
        and cachedClearPos
        and (sHrp.Position - cachedClearPos).Magnitude <= 0.35
        and cachedClearOffset then
        return cachedClearOffset
    end

    local back = -Vector3.new(sHrp.CFrame.LookVector.X, 0, sHrp.CFrame.LookVector.Z)
    if back.Magnitude < 0.1 then back = Vector3.new(0, 0, -1) else back = back.Unit end
    local right = Vector3.new(-back.Z, 0, back.X)

    local dirs = {
        back,
        right,
        -right,
        -back,
        (back + right).Unit,
        (back - right).Unit,
        (-back + right).Unit,
        (-back - right).Unit
    }

    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    rayParams.RespectCanCollide = true
    local filterList = {}
    if targetChar then table.insert(filterList, targetChar) end
    if myChar then table.insert(filterList, myChar) end
    rayParams.FilterDescendantsInstances = filterList

    -- Rotate radius slightly closer on retries to break stubborn prop occlusion
    local radius = (idx >= 4) and 0.72 or ((idx >= 1) and 0.90 or 1.05)
    local chosenOffset = dirs[1] * radius

    for step = 0, #dirs - 1 do
        local d = dirs[((idx + step) % #dirs) + 1]
        local obsHit = workspace:Raycast(sHrp.Position, d * (radius + 0.55), rayParams)
        if not obsHit then
            local candPos = sHrp.Position + (d * radius)
            local floorHit = workspace:Raycast(candPos + Vector3.new(0, 0.5, 0), Vector3.new(0, -10, 0), rayParams)
            if floorHit then
                chosenOffset = d * radius
                break
            end
        end
    end

    -- Fallback: ultra-close 0.55 stud overlap if boxed tightly in a corner
    if idx > 0 and workspace:Raycast(sHrp.Position, chosenOffset.Unit * (chosenOffset.Magnitude + 0.3), rayParams) then
        chosenOffset = dirs[(idx % #dirs) + 1] * 0.55
    end

    cachedClearTarget = targetChar
    cachedClearPos = sHrp.Position
    cachedClearAngleIdx = idx
    cachedClearOffset = chosenOffset
    return chosenOffset
end

-- Calculates velocity-predicted intercept CFrame (moving) or obstacle-clear sweet-spot CFrame (stationary)
local function computeInterceptCFrame(sHrp, frameVel, targetChar, stationaryAngleIdx)
    local rawVel = sHrp.AssemblyLinearVelocity
    local horizRaw = Vector3.new(rawVel.X, 0, rawVel.Z)
    local horizVel = horizRaw
    if frameVel then
        local horizFrame = Vector3.new(frameVel.X, 0, frameVel.Z)
        if horizFrame.Magnitude > horizRaw.Magnitude and horizFrame.Magnitude <= 35 then
            horizVel = horizFrame
        end
    end
    local speed = horizVel.Magnitude
    local interceptPos
    if speed > 1.5 then
        local moveDir = horizVel.Unit
        local leadDist = math.clamp(speed * 0.11, 0.9, 2.6)
        interceptPos = sHrp.Position + (moveDir * leadDist) + Vector3.new(0, 0.1, 0)
    else
        local offset = getClearStationaryOffset(player.Character, targetChar, sHrp, stationaryAngleIdx or 0)
        interceptPos = sHrp.Position + offset + Vector3.new(0, 0.05, 0)
    end
    local lookTarget = Vector3.new(sHrp.Position.X, interceptPos.Y, sHrp.Position.Z)
    return CFrame.lookAt(interceptPos, lookTarget), speed
end

-- Comprehensive Auto Hit execution across Android executors and PC (Shared core for Standard & EX)
local lastGuiInputHitTime = 0
local cachedHitChar = nil
local cachedWeaponParts = {}
local lastWeaponScanTime = 0

local function refreshCachedWeaponParts(myChar)
    local now = tick()
    if cachedHitChar == myChar and (now - lastWeaponScanTime) < 1.0 then
        return
    end
    cachedHitChar = myChar
    lastWeaponScanTime = now
    cachedWeaponParts = {}
    local rightArm = myChar:FindFirstChild("Right Arm") or myChar:FindFirstChild("RightHand")
    if rightArm and rightArm:IsA("BasePart") then
        table.insert(cachedWeaponParts, rightArm)
    end
    for _, part in ipairs(myChar:GetDescendants()) do
        if part:IsA("BasePart") and part ~= rightArm then
            local pLower = part.Name:lower()
            if pLower:find("weapon") or pLower:find("blade") or pLower:find("knife") or pLower:find("machete") or pLower:find("axe") or pLower:find("cleaver") then
                table.insert(cachedWeaponParts, part)
            end
        end
    end
end

local function executeKillerHitCore(targetChar, useIntercept, fireSwingRemotes, frameVel, stationaryAngleIdx, includeLunge)
    local myChar = player.Character
    if not myChar then return end

    local myHrp = myChar:FindFirstChild("HumanoidRootPart")
    if not myHrp then return end

    local sHrp = targetChar and targetChar:FindFirstChild("HumanoidRootPart")
    if sHrp then
        if useIntercept then
            local targetCF = computeInterceptCFrame(sHrp, frameVel, targetChar, stationaryAngleIdx)
            myHrp.CFrame = targetCF
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
        else
            -- Snap Killer body directly towards survivor
            local lookTarget = Vector3.new(sHrp.Position.X, myHrp.Position.Y, sHrp.Position.Z)
            myHrp.CFrame = CFrame.lookAt(myHrp.Position, lookTarget)

            -- Melee Range Step: ensure close physical proximity (< 2.5 studs)
            local curDist = (myHrp.Position - sHrp.Position).Magnitude
            if curDist > 2.5 then
                local behindPos = sHrp.Position - (sHrp.CFrame.LookVector * 1.8) + Vector3.new(0, 0.2, 0)
                myHrp.CFrame = CFrame.lookAt(behindPos, sHrp.Position)
            end
        end
    end

    local remotes = getVDRemotes()

    -- Official Violence District Attack Remotes
    if fireSwingRemotes and remotes.Attacks then
        if remotes.Attacks:FindFirstChild("BasicAttack") then
            pcall(function() remotes.Attacks.BasicAttack:FireServer() end)
        end
        if includeLunge ~= false and remotes.Attacks:FindFirstChild("Lunge") then
            pcall(function() remotes.Attacks.Lunge:FireServer() end)
        end
    end

    -- Multi-limb target parts (HumanoidRootPart + Torso + Head) for LungeDetect & firetouchinterest
    local hitParts = {}
    if sHrp then table.insert(hitParts, sHrp) end
    local torsoPart = targetChar and (targetChar:FindFirstChild("UpperTorso") or targetChar:FindFirstChild("Torso"))
    if torsoPart and torsoPart:IsA("BasePart") then
        table.insert(hitParts, torsoPart)
    end
    if useIntercept then
        local headPart = targetChar and targetChar:FindFirstChild("Head")
        if headPart and headPart:IsA("BasePart") then
            table.insert(hitParts, headPart)
        end
    end

    -- Official LungeDetect blade collision report (essential for hitting moving & crouched/stationary targets in EX mode)
    if useIntercept and #hitParts > 0 and remotes.Attacks and remotes.Attacks:FindFirstChild("LungeDetect") then
        for _, hp in ipairs(hitParts) do
            pcall(function() remotes.Attacks.LungeDetect:FireServer(hp, hp.Position) end)
        end
    end

    -- Physical Weapon & Arm Hitbox Collision Simulation (cached for zero-lag 0.001s spam)
    if typeof(firetouchinterest) == "function" and #hitParts > 0 then
        pcall(function()
            refreshCachedWeaponParts(myChar)
            local touchTargets = useIntercept and hitParts or { hitParts[1] }
            for _, part in ipairs(cachedWeaponParts) do
                if part and part.Parent then
                    for _, tp in ipairs(touchTargets) do
                        firetouchinterest(part, tp, 0)
                        firetouchinterest(part, tp, 1)
                    end
                end
            end
        end)
    end

    if not fireSwingRemotes then return end

    -- Equipped Tool Activation
    for _, item in ipairs(myChar:GetChildren()) do
        if item:IsA("Tool") then
            pcall(function() item:Activate() end)
        end
    end

    -- Mobile Attack GUI Button + Center Tap (throttled to 0.12s to prevent Android touch queue lockup)
    if (tick() - lastGuiInputHitTime) >= 0.12 then
        lastGuiInputHitTime = tick()
        pcall(function()
            local pg = player:FindFirstChild("PlayerGui")
            if pg then
                for _, guiName in ipairs({"Slasher-mob", "Slasher", "Slasher-con", "Killer-mob", "KillerGui", "MobileGui"}) do
                    local g = pg:FindFirstChild(guiName)
                    if g then
                        for _, btn in ipairs(g:GetDescendants()) do
                            if btn:IsA("GuiButton") and (btn.Name:lower() == "attack" or btn.Name:lower():find("slash") or btn.Name:lower():find("punch") or btn.Name:lower():find("hit")) then
                                if typeof(firesignal) == "function" then
                                    pcall(firesignal, btn.MouseButton1Down)
                                    pcall(firesignal, btn.Activated)
                                    pcall(firesignal, btn.MouseButton1Up)
                                    pcall(firesignal, btn.MouseButton1Click)
                                end
                                local bPos = btn.AbsolutePosition + (btn.AbsoluteSize / 2)
                                pcall(function()
                                    if VirtualInputManager and typeof(VirtualInputManager.SendTouchEvent) == "function" then
                                        VirtualInputManager:SendTouchEvent(3, 0, bPos.X, bPos.Y)
                                        VirtualInputManager:SendTouchEvent(3, 2, bPos.X, bPos.Y)
                                    end
                                end)
                            end
                        end
                    end
                end
            end
        end)

        pcall(function()
            local cam = workspace.CurrentCamera
            local vp = cam and cam.ViewportSize or Vector2.new(800, 600)
            local cx = vp.X / 2
            local cy = vp.Y / 2
            if VirtualInputManager then
                if typeof(VirtualInputManager.SendMouseButtonEvent) == "function" then
                    VirtualInputManager:SendMouseButtonEvent(cx, cy, 0, true, game, 0)
                    VirtualInputManager:SendMouseButtonEvent(cx, cy, 0, false, game, 0)
                end
                if typeof(VirtualInputManager.SendTouchEvent) == "function" then
                    VirtualInputManager:SendTouchEvent(3, 0, cx, cy)
                    VirtualInputManager:SendTouchEvent(3, 2, cx, cy)
                end
            end
        end)
    end
end

local function executeKillerHit(targetChar)
    executeKillerHitCore(targetChar, false, true, nil, 0, true)
end

local function executeKillerHitEX(targetChar, fireSwingRemotes, frameVel, stationaryAngleIdx, includeLunge)
    executeKillerHitCore(targetChar, true, fireSwingRemotes, frameVel, stationaryAngleIdx, includeLunge)
end

-- Continuous frame-locked Auto Aim for Killer (Works whether Auto Catch is ON or OFF)
updateKillerAim = function()
    pcall(function()
        RunService:UnbindFromRenderStep("KillerAutoAim")
    end)
    if killerAimConn then
        pcall(function() killerAimConn:Disconnect() end)
        killerAimConn = nil
    end

    if not autoAimSurvivorEnabled then return end

    local function performAim()
        pcall(function()
            if not autoAimSurvivorEnabled then return end
            if autoCatchEXEnabled and (exFailPauseActive or exPostKnockPauseActive) then return end

            local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            if not myHrp then return end

            local ignoreBots = (autoCatchEnabled or autoCatchEXEnabled) and catchBotsIgnoredActive
            local target = currentKillerTarget
            if target and ignoreBots and isSurvivorBot(target) then
                target = nil
            end
            local targetLockedEX = autoCatchEXEnabled
                and target
                and target.Parent
                and not isEXTargetOutOfPlay(target, myHrp)
                and not isEXTargetTrulyKnocked(target)
            if not target or not target.Parent or (not targetLockedEX and not isSurvivorValidTarget(target)) then
                local nowClock = tick()
                if vdESPState and vdESPState.aimNullSearchUntil and nowClock < vdESPState.aimNullSearchUntil then
                    return
                end
                local nearest, nDist = findNearestSurvivor(ignoreBots, autoCatchEXEnabled and EX_MAX_TARGET_DISTANCE or nil)
                if nearest then
                    target = nearest
                    currentKillerTarget = nearest
                    if vdESPState then vdESPState.aimNullSearchUntil = 0 end
                else
                    if vdESPState then vdESPState.aimNullSearchUntil = nowClock + 0.14 end
                    return
                end
            end

            local sHrp = target:FindFirstChild("HumanoidRootPart")
            if not sHrp then return end

            local cam = workspace.CurrentCamera
            if not cam then return end

            local aimYOffset = autoCatchEXEnabled and 0.25 or 1.2
            local aimPos = sHrp.Position + Vector3.new(0, aimYOffset, 0)

            -- Lock Camera directly at Survivor
            cam.CFrame = CFrame.lookAt(cam.CFrame.Position, aimPos)

            -- Lock Killer body towards Survivor for server hit validation
            local lookTarget = Vector3.new(sHrp.Position.X, myHrp.Position.Y, sHrp.Position.Z)
            myHrp.CFrame = CFrame.lookAt(myHrp.Position, lookTarget)
        end)
    end

    local ok = pcall(function()
        RunService:BindToRenderStep("KillerAutoAim", 201, performAim)
    end)
    if not ok then
        killerAimConn = RunService.RenderStepped:Connect(performAim)
    end
end

-- Standalone Killer Combat Loop (Runs when Auto Aim or Auto Hit is ON; sleeps cleanly when idle or in Lobby)
task.spawn(function()
    while scriptRunning do
        local isStandaloneActive = (autoAimSurvivorEnabled or autoHitSurvivorEnabled)
            and not autoCatchEnabled
            and not autoCatchEXEnabled
            and not (vdESPState and vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded())

        if not isStandaloneActive then
            task.wait(0.25)
        else
            local hasTarget = false
            pcall(function()
                local myChar = player.Character
                local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                if myHrp then
                    local targetSurvivor, dist = findNearestSurvivor()
                    if targetSurvivor then
                        hasTarget = true
                        currentKillerTarget = targetSurvivor

                        -- Auto Hit trigger when within hit reach distance (slider: 6 - 20 studs, default 10)
                        if autoHitSurvivorEnabled and dist <= hitReachDistance then
                            if (tick() - lastKillerHitTime) >= 0.08 then
                                lastKillerHitTime = tick()
                                executeKillerHit(targetSurvivor)
                            end
                        end
                    else
                        currentKillerTarget = nil
                    end
                end
            end)
            task.wait(hasTarget and 0.02 or 0.15)
        end
    end
end)

-- Unified travel function to reach any 3D world coordinate
local function travelToTargetLocation(targetPos, stopReach, activeCheck)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
    if not myHrp or not targetPos then return false end

    local reach = stopReach or 5.0
    local dist = (myHrp.Position - targetPos).Magnitude
    if dist <= reach then return true end

    local checkActive = activeCheck or function() return true end

    if killerTravelMode == "Instant Teleport" then
        local fromPos = myHrp.Position
        local dir = (targetPos - fromPos)
        local horiz = Vector3.new(dir.X, 0, dir.Z)
        local standPos
        if horiz.Magnitude > 0.5 then
            standPos = targetPos - horiz.Unit * 2.5 + Vector3.new(0, 0.5, 0)
        else
            standPos = targetPos + Vector3.new(0, 0.5, 2.5)
        end
        local targetCF = CFrame.lookAt(standPos, Vector3.new(targetPos.X, standPos.Y, targetPos.Z))
        for attempt = 1, 3 do
            myHrp.CFrame = targetCF
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            task.wait(0.001)
            if (myHrp.Position - targetPos).Magnitude <= (reach + 1.5) then
                break
            end
        end
        return (myHrp.Position - targetPos).Magnitude <= (reach + 2.0)

    elseif killerTravelMode == "Safe Teleport" then
        startTravelNoClip()
        local step = math.clamp((vdESPState and vdESPState.safeTeleportStep) or killerSafeTeleportStep or 3.5, 1.0, 6.0)
        local fromPos = myHrp.Position
        local toDest = (targetPos - fromPos)
        local totalDist = toDest.Magnitude

        if totalDist <= reach then
            stopTravelNoClip()
            return true
        end

        local dir = (totalDist > 0.001) and toDest.Unit or Vector3.new(0, 0, 1)
        local numSteps = math.max(1, math.ceil(totalDist / step))

        for s = 1, numSteps do
            if not checkActive() or not scriptRunning then break end

            local frac = math.min(1.0, s / numSteps)
            local nextPos = fromPos:Lerp(targetPos, frac)

            myHrp.CFrame = CFrame.lookAt(nextPos, nextPos + dir)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero

            task.wait(0.015)

            if (myHrp.Position - targetPos).Magnitude <= reach then
                break
            end
        end

        pcall(function()
            myHrp.CFrame = CFrame.lookAt(targetPos, targetPos + dir)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
        end)
        task.wait(0.02)

        stopTravelNoClip()
        return (myHrp.Position - targetPos).Magnitude <= (reach + 2.0)

    elseif killerTravelMode == "Run Normally" then
        local waypoints = computeSmartWaypoints(myHrp.Position, targetPos, nil, nil, nil)
        if not waypoints or #waypoints == 0 then
            waypoints = { { Position = myHrp.Position }, { Position = targetPos } }
        end

        pcall(function() myChar:SetAttribute("Sprinting", true) end)

        for wpIdx, wp in ipairs(waypoints) do
            if not checkActive() then break end
            if (myHrp.Position - targetPos).Magnitude <= reach then break end

            if wp.Action == Enum.PathWaypointAction.Jump and hum then
                hum.Jump = true
            end

            if hum then
                hum:MoveTo(wp.Position)

                local wpStartTime = tick()
                local lastPos = myHrp.Position
                local lastCheckTime = tick()
                local stuckCounter = 0

                while checkActive() and (myHrp.Position - wp.Position).Magnitude > 2.8 and (tick() - wpStartTime) < 3.5 do
                    if (tick() - lastCheckTime) >= 0.15 then
                        local distMoved = (myHrp.Position - lastPos).Magnitude
                        lastPos = myHrp.Position
                        lastCheckTime = tick()

                        if distMoved < 0.25 then
                            stuckCounter = stuckCounter + 1
                            if stuckCounter >= 2 then
                                hum.Jump = true
                                local hasWall, _, hitPos, hitNormal = checkWallCollision(myHrp.Position, wp.Position, myChar)
                                if hasWall and hitNormal then
                                    local sideDeflect = Vector3.new(-hitNormal.Z, 0, hitNormal.X).Unit * 3.0
                                    hum:MoveTo(myHrp.Position + sideDeflect)
                                    task.wait(0.18)
                                end
                                hum:MoveTo(wp.Position)
                                stuckCounter = 0
                            end
                        else
                            stuckCounter = 0
                        end
                    end
                    task.wait(0.04)
                end
            end
        end
        return (myHrp.Position - targetPos).Magnitude <= (reach + 2.5)
    end

    return false
end

local function travelToSurvivor(targetChar)
    local myChar = player.Character
    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
    local hum = myChar and myChar:FindFirstChildOfClass("Humanoid")
    if not myHrp or not targetChar then return false end

    local targetHrp = targetChar:FindFirstChild("HumanoidRootPart")
    if not targetHrp then return false end

    local targetPos = targetHrp.Position
    local dist = (myHrp.Position - targetPos).Magnitude
    if dist <= 2.2 then return true end

    -- 1. INSTANT TELEPORT (ALWAYS BEHIND SURVIVOR AT 2.2 STUDS FACING THEIR BACK)
    if killerTravelMode == "Instant Teleport" then
        local behindPos = targetPos - (targetHrp.CFrame.LookVector * 2.2) + Vector3.new(0, 0.2, 0)
        local behindCF = CFrame.lookAt(behindPos, targetPos)
        myHrp.CFrame = behindCF
        myHrp.AssemblyLinearVelocity = Vector3.zero
        myHrp.AssemblyAngularVelocity = Vector3.zero
        task.wait(0.001)
        return (myHrp.Position - targetPos).Magnitude <= 3.8

    -- 2. SAFE TELEPORT (WAYPOINTS CLOSING IN TO 2.8 STUDS)
    elseif killerTravelMode == "Safe Teleport" then
        return travelToTargetLocation(targetHrp.Position, 2.8, function()
            return (autoCatchEnabled or autoCatchEXEnabled) and targetChar.Parent and isSurvivorValidTarget(targetChar) and not isKillerStunnedOrLocked(myChar)
        end)

    -- 3. RUN NORMALLY (WAYPOINTS CLOSING IN TO 3.2 STUDS)
    elseif killerTravelMode == "Run Normally" then
        return travelToTargetLocation(targetHrp.Position, 3.2, function()
            return (autoCatchEnabled or autoCatchEXEnabled) and targetChar.Parent and isSurvivorValidTarget(targetChar) and not isKillerStunnedOrLocked(myChar)
        end)
    end

    return false
end

-- ============================================================
-- AUTO HOOK SURVIVOR BACKGROUND LOOP
-- ============================================================
task.spawn(function()
    while scriptRunning do
        local isAutoHookActiveNow = autoHookSurvivorEnabled
            and not autoCatchEnabled
            and not autoCatchEXEnabled
            and not isHookActionActive
            and not (vdESPState and vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded())

        if not isAutoHookActiveNow then
            task.wait(0.30)
        else
            pcall(function()
                local myChar = player.Character
                local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                if not myHrp then return end

                local carrying = isKillerCarrying(myChar)

                if carrying then
                    -- --------------------------------------------------------
                    -- STAGE 2: CARRYING SURVIVOR -> TRANSPORT TO NEAREST HOOK
                    -- --------------------------------------------------------
                    local hookPart, hookDist = findNearestAvailableHook()
                    if hookPart then
                        isHookActionActive = true

                        -- Move to hook if not in reach
                        if hookDist > 4.5 then
                            travelToTargetLocation(hookPart.Position, 4.0, function()
                                return autoHookSurvivorEnabled and not autoCatchEnabled and not autoCatchEXEnabled and isKillerCarrying(myChar)
                            end)
                        end

                        -- When at hook (<= 8.5 studs): execute hang
                        local currentDist = (myHrp.Position - hookPart.Position).Magnitude
                        if currentDist <= 8.5 then
                            local standCF = getHookStandCFrame(hookPart)
                            myHrp.CFrame = standCF
                            myHrp.AssemblyLinearVelocity = Vector3.zero
                            myHrp.AssemblyAngularVelocity = Vector3.zero

                            local reqId = HttpService:GenerateGUID(false)
                            local remotes = getVDRemotes()

                            -- 1. Fire HookEvent (Client -> Server initiation)
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookEvent") then
                                pcall(function() remotes.Carry.HookEvent:FireServer(hookPart, reqId, myChar) end)
                            end

                            -- 2. Fire ProximityPrompts on the hook
                            pcall(function()
                                local hookModel = hookPart:FindFirstAncestorOfClass("Model") or hookPart.Parent
                                if hookModel then
                                    for _, prompt in ipairs(hookModel:GetDescendants()) do
                                        if prompt:IsA("ProximityPrompt") then
                                            if typeof(fireproximityprompt) == "function" then
                                                pcall(function() fireproximityprompt(prompt) end)
                                            end
                                        end
                                    end
                                end
                            end)

                            -- 3. Small delay matching native game interaction cycle before HookCommit
                            task.wait(0.08)

                            -- 4. Fire HookCommit (Client -> Server confirmation)
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, reqId, myChar) end)
                            end

                            -- Wait for hook animation/server sync with fallback re-commit
                            local waitTimeout = tick() + 2.5
                            while tick() < waitTimeout and isKillerCarrying(myChar) do
                                task.wait(0.1)
                                if isKillerCarrying(myChar) and remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                    pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, reqId, myChar) end)
                                end
                            end
                            if not isKillerCarrying(myChar) then
                                WindUI:Notify({ Title = "🪝 Survivor Hooked!", Content = "Target successfully hung on hook.", Duration = 2.5 })
                            end
                        end

                        isHookActionActive = false
                    end

                else
                    -- --------------------------------------------------------
                    -- STAGE 1: NOT CARRYING -> FIND DOWNED SURVIVOR & PICK UP
                    -- --------------------------------------------------------
                    local downedSurvivor, downedDist = findNearestDownedSurvivor()
                    if downedSurvivor and downedSurvivor:FindFirstChild("HumanoidRootPart") then
                        isHookActionActive = true
                        local dHrp = downedSurvivor.HumanoidRootPart

                        -- Move to downed survivor if not in reach
                        if downedDist > 4.5 then
                            travelToTargetLocation(dHrp.Position, 4.0, function()
                                return autoHookSurvivorEnabled and not autoCatchEnabled and not autoCatchEXEnabled and not isKillerCarrying(myChar) and isSurvivorDowned(downedSurvivor)
                            end)
                        end

                        -- When at survivor (<= 8.5 studs): pick up / carry
                        local currentDist = (myHrp.Position - dHrp.Position).Magnitude
                        if currentDist <= 8.5 and isSurvivorDowned(downedSurvivor) then
                            local lookTarget = Vector3.new(dHrp.Position.X, myHrp.Position.Y, dHrp.Position.Z)
                            myHrp.CFrame = CFrame.lookAt(myHrp.Position, lookTarget)

                            local remotes = getVDRemotes()

                            -- Fire Carry remote from the dump.lua
                            if remotes.Carry and remotes.Carry:FindFirstChild("CarrySurvivorEvent") then
                                pcall(function() remotes.Carry.CarrySurvivorEvent:FireServer(downedSurvivor) end)
                            end

                            -- Trigger ProximityPrompts on downed survivor
                            pcall(function()
                                for _, prompt in ipairs(downedSurvivor:GetDescendants()) do
                                    if prompt:IsA("ProximityPrompt") then
                                        if typeof(fireproximityprompt) == "function" then
                                            pcall(function() fireproximityprompt(prompt) end)
                                        end
                                    end
                                end
                            end)

                            -- Wait briefly for pickup to register
                            local waitTimeout = tick() + 2.0
                            while tick() < waitTimeout and not isKillerCarrying(myChar) do
                                task.wait(0.1)
                            end
                            if isKillerCarrying(myChar) then
                                WindUI:Notify({ Title = "🎒 Survivor Picked Up", Content = "Carrying survivor to nearest hook...", Duration = 2 })
                            end
                        end

                        isHookActionActive = false
                    end
                end
            end)
            task.wait(0.10)
        end
    end
end)

V_KillerSection:Dropdown({
    Title = "Killer Travel Mode",
    Description = "Method used to catch up to survivors & transport to hooks",
    Values = { "Instant Teleport", "Safe Teleport", "Run Normally" },
    Value = "Instant Teleport",
    Callback = function(v)
        killerTravelMode = v
    end
})

-- ============================================================
-- TELEPORT TO SPECIFIC SURVIVOR (CHOOSE FROM LIST)
-- ============================================================
local selectedTeleportSurvivor = nil
local survivorDropdownRef = nil

local function getAliveSurvivorList()
    local result = {}
    local myChar = player.Character
    local seen = {}

    -- 1. Check all survivors currently detected & tracked by autonomous supervisor!
    if trackedSurvivors then
        for c, data in pairs(trackedSurvivors) do
            if c and c.Parent and c ~= myChar and not seen[c] then
                local hrp = c:FindFirstChild("HumanoidRootPart")
                if hrp and c:IsDescendantOf(workspace) then
                    seen[c] = true
                    local plr = (typeof(data) == "table" and data.player) or Players:GetPlayerFromCharacter(c)
                    local pName = (typeof(data) == "table" and data.name) or (plr and (plr.DisplayName or plr.Name)) or c.Name
                    local isBot = (plr == nil)
                    local status = (isCharacterKnocked and isCharacterKnocked(c)) and " [Downed]" or ((isCharacterHooked and isCharacterHooked(c)) and " [Hooked]" or "")
                    local botTag = isBot and " [Bot]" or ""
                    local label = string.format("%s%s%s", pName, botTag, status)
                    table.insert(result, {
                        label = label,
                        player = plr,
                        character = c,
                        name = pName
                    })
                end
            end
        end
    end

    -- 2. Check Players
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= player and plr.Character and plr.Character ~= myChar and not seen[plr.Character] then
            local c = plr.Character
            local hrp = c:FindFirstChild("HumanoidRootPart")
            if hrp and c:IsDescendantOf(workspace) and not isEntityInLobbyOrSpectating(c, plr) then
                local isKiller = isCharacterKiller(c, plr) or (getKiller and c == getKiller())
                if not isKiller then
                    seen[c] = true
                    local pName = plr.DisplayName or plr.Name
                    local status = isCharacterKnocked(c) and " [Downed]" or (isCharacterHooked(c) and " [Hooked]" or "")
                    local label = string.format("%s (@%s)%s", pName, plr.Name, status)
                    table.insert(result, {
                        label = label,
                        player = plr,
                        character = c,
                        name = plr.Name
                    })
                end
            end
        end
    end

    -- 3. Check workspace subfolders & top-level models for bot/NPC survivors
    local searchContainers = { workspace }
    for _, fName in ipairs({ "Bots", "NPCs", "Survivors", "Players", "Characters", "Match", "Entities", "Map" }) do
        local folder = workspace:FindFirstChild(fName)
        if folder and (folder:IsA("Folder") or folder:IsA("Model")) then
            table.insert(searchContainers, folder)
        end
    end

    for _, container in ipairs(searchContainers) do
        for _, obj in ipairs(container:GetChildren()) do
            if obj:IsA("Model") and obj ~= myChar and not seen[obj] then
                local hrp = obj:FindFirstChild("HumanoidRootPart")
                local hum = obj:FindFirstChildOfClass("Humanoid")
                if hrp and hum and obj:IsDescendantOf(workspace) and not isEntityInLobbyOrSpectating(obj) then
                    local plr = Players:GetPlayerFromCharacter(obj)
                    local isKiller = isCharacterKiller(obj, plr) or (getKiller and obj == getKiller())
                    if not isKiller then
                        seen[obj] = true
                        local pName = plr and (plr.DisplayName or plr.Name) or obj.Name
                        local isBot = (plr == nil)
                        local status = isCharacterKnocked(obj) and " [Downed]" or (isCharacterHooked(obj) and " [Hooked]" or "")
                        local botTag = isBot and " [Bot]" or ""
                        local label = string.format("%s%s%s", pName, botTag, status)
                        table.insert(result, {
                            label = label,
                            player = plr,
                            character = obj,
                            name = pName
                        })
                    end
                end
            end
        end
    end

    -- 4. Check CollectionService tagged survivors/bots
    if CollectionService then
        for _, tag in ipairs({ "Survivor", "Survivors", "Bot", "NPC", "SurvivorBot", "CarryTestDummy" }) do
            for _, obj in ipairs(CollectionService:GetTagged(tag)) do
                if obj:IsA("Model") and obj ~= myChar and not seen[obj] then
                    local hrp = obj:FindFirstChild("HumanoidRootPart")
                    local hum = obj:FindFirstChildOfClass("Humanoid")
                    if hrp and hum and obj:IsDescendantOf(workspace) and not isEntityInLobbyOrSpectating(obj) then
                        local plr = Players:GetPlayerFromCharacter(obj)
                        local isKiller = isCharacterKiller(obj, plr) or (getKiller and obj == getKiller())
                        if not isKiller then
                            seen[obj] = true
                            local pName = plr and (plr.DisplayName or plr.Name) or obj.Name
                            local isBot = (plr == nil)
                            local status = isCharacterKnocked(obj) and " [Downed]" or (isCharacterHooked(obj) and " [Hooked]" or "")
                            local botTag = isBot and " [Bot]" or ""
                            local label = string.format("%s%s%s", pName, botTag, status)
                            table.insert(result, {
                                label = label,
                                player = plr,
                                character = obj,
                                name = pName
                            })
                        end
                    end
                end
            end
        end
    end

    return result
end

local function getAliveSurvivorLabels()
    local list = getAliveSurvivorList()
    local labels = {}
    for _, s in ipairs(list) do
        table.insert(labels, s.label)
    end
    if #labels == 0 then
        table.insert(labels, "No Survivors Found")
    end
    return labels
end

local okSurvivorLabels, fetchedSurvivorLabels = pcall(getAliveSurvivorLabels)
local initialSurvivorLabels = (okSurvivorLabels and type(fetchedSurvivorLabels) == "table" and #fetchedSurvivorLabels > 0) and fetchedSurvivorLabels or { "No Survivors Found" }
survivorDropdownRef = V_KillerSection:Dropdown({
    Title = "Select Survivor (Teleport Target)",
    Description = "Choose an active survivor from the match to teleport to",
    Values = initialSurvivorLabels,
    Value = initialSurvivorLabels[1],
    Callback = function(v)
        selectedTeleportSurvivor = v
    end
})

V_KillerSection:Button({
    Title = "🔄 Refresh Survivor List",
    Description = "Scans match and refreshes the survivor list in the dropdown above",
    Callback = function()
        local newLabels = getAliveSurvivorLabels()
        pcall(function()
            if survivorDropdownRef and survivorDropdownRef.Refresh then
                survivorDropdownRef:Refresh(newLabels)
            elseif survivorDropdownRef and survivorDropdownRef.SetValues then
                survivorDropdownRef:SetValues(newLabels)
            end
            if survivorDropdownRef then
                survivorDropdownRef.Values = newLabels
            end
        end)
        local count = (newLabels[1] == "No Survivors Found") and 0 or #newLabels
        WindUI:Notify({ Title = "Survivor List Refreshed", Content = string.format("Found %d active survivor(s).", count), Duration = 2.5 })
    end
})

-- Dynamic Auto-Refresher for Survivor Dropdown (Refreshes automatically every 1.5s during match; sleeps in Lobby)
task.spawn(function()
    while scriptRunning do
        pcall(function()
            if survivorDropdownRef then
                local newLabels
                if vdESPState and vdESPState.isLocalLobbyOrEnded and vdESPState.isLocalLobbyOrEnded() then
                    newLabels = { "No Survivors Found" }
                else
                    local liveList = getAliveSurvivorList()
                    newLabels = {}
                    for _, s in ipairs(liveList) do
                        table.insert(newLabels, s.label)
                    end
                    if #newLabels == 0 then
                        table.insert(newLabels, "No Survivors Found")
                    end
                end

                local currentVals = survivorDropdownRef.Values or {}
                local changed = (#currentVals ~= #newLabels)
                if not changed then
                    for i, lbl in ipairs(newLabels) do
                        local curItem = typeof(currentVals[i]) == "table" and currentVals[i].Title or currentVals[i]
                        if curItem ~= lbl then
                            changed = true
                            break
                        end
                    end
                end

                if changed then
                    if survivorDropdownRef.Refresh then
                        survivorDropdownRef:Refresh(newLabels)
                    elseif survivorDropdownRef.SetValues then
                        survivorDropdownRef:SetValues(newLabels)
                    end
                    survivorDropdownRef.Values = newLabels

                    -- Auto-select first survivor if current selection is invalid or "No Survivors Found"
                    local validSelection = false
                    if selectedTeleportSurvivor and selectedTeleportSurvivor ~= "No Survivors Found" then
                        for _, lbl in ipairs(newLabels) do
                            if lbl == selectedTeleportSurvivor then
                                validSelection = true
                                break
                            end
                        end
                    end
                    if not validSelection and newLabels[1] ~= "No Survivors Found" then
                        selectedTeleportSurvivor = newLabels[1]
                        if survivorDropdownRef.Select then
                            pcall(function() survivorDropdownRef:Select(newLabels[1]) end)
                        end
                    end
                end
            end
        end)
        task.wait(1.5)
    end
end)

V_KillerSection:Button({
    Title = "⚡ Teleport to Chosen Survivor",
    Description = "Instantly teleports 2.5 studs directly behind the selected survivor facing their back",
    Callback = function()
        local myChar = player.Character
        local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
        if not myHrp then
            WindUI:Notify({ Title = "Teleport Failed", Content = "Your character is not available!", Duration = 2 })
            return
        end

        -- Fetch live survivor list
        local survivors = getAliveSurvivorList()

        -- Robust fallbacks if getAliveSurvivorList had 0 entries
        if #survivors == 0 then
            local nearest, nDist = findNearestSurvivor()
            if nearest and nearest:FindFirstChild("HumanoidRootPart") then
                table.insert(survivors, {
                    label = nearest.Name,
                    character = nearest,
                    name = nearest.Name
                })
            end
        end

        if #survivors == 0 then
            local downed, dDist = findNearestDownedSurvivor()
            if downed and downed:FindFirstChild("HumanoidRootPart") then
                table.insert(survivors, {
                    label = downed.Name .. " [Downed]",
                    character = downed,
                    name = downed.Name
                })
            end
        end

        if #survivors == 0 and trackedSurvivors then
            for c, _ in pairs(trackedSurvivors) do
                if c and c.Parent and c ~= myChar and c:FindFirstChild("HumanoidRootPart") then
                    table.insert(survivors, {
                        label = c.Name,
                        character = c,
                        name = c.Name
                    })
                end
            end
        end

        if #survivors == 0 then
            WindUI:Notify({ Title = "Teleport Failed", Content = "No survivors detected in the match!", Duration = 2.5 })
            return
        end

        local targetEntry = nil
        if selectedTeleportSurvivor and selectedTeleportSurvivor ~= "No Survivors Found" then
            for _, s in ipairs(survivors) do
                if s.label == selectedTeleportSurvivor or s.name == selectedTeleportSurvivor or s.label:find(selectedTeleportSurvivor, 1, true) then
                    targetEntry = s
                    break
                end
            end
        end

        -- If none selected or selection not found, default to first available survivor
        if not targetEntry then
            targetEntry = survivors[1]
        end

        if not targetEntry or not targetEntry.character or not targetEntry.character:FindFirstChild("HumanoidRootPart") then
            WindUI:Notify({ Title = "Teleport Failed", Content = "Target survivor character not found!", Duration = 2.5 })
            return
        end

        local tChar = targetEntry.character
        local tHrp = tChar.HumanoidRootPart

        -- Teleport 2.5 studs behind survivor facing their back
        local behindPos = tHrp.Position - (tHrp.CFrame.LookVector * 2.5) + Vector3.new(0, 0.2, 0)
        local behindCF = CFrame.lookAt(behindPos, tHrp.Position)

        for attempt = 1, 3 do
            myHrp.CFrame = behindCF
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            task.wait(0.001)
        end

        currentKillerTarget = tChar

        local tName = targetEntry.player and (targetEntry.player.DisplayName or targetEntry.player.Name) or targetEntry.name or "Survivor"
        WindUI:Notify({
            Title = "⚡ Teleported to Survivor",
            Content = string.format("Warped behind %s!", tName),
            Duration = 2.5
        })
    end
})

V_KillerSection:Slider({
    Title = "Hit Reach Distance",
    Description = "Distance in studs to trigger Auto Aim & Auto Hit (6 - 20 studs)",
    Step = 1,
    Value = {
        Min = 6,
        Max = 20,
        Default = 10,
    },
    Callback = function(val)
        hitReachDistance = tonumber(val) or 10
    end
})

local standaloneAimUserSetting = false
local standaloneHitUserSetting = false

V_KillerSection:Toggle({
    Title = "Auto Aim to Survivor",
    Description = "Locks camera directly at target Survivor when in reach (Active even without Auto Catch)",
    Default = false,
    Callback = function(v)
        standaloneAimUserSetting = v
        autoAimSurvivorEnabled = v or autoCatchEnabled or autoCatchEXEnabled
        updateKillerAim()
    end
})

V_KillerSection:Toggle({
    Title = "Auto Hit Survivor",
    Description = "Automatically executes attack when survivor is in reach (Active even without Auto Catch)",
    Default = false,
    Callback = function(v)
        standaloneHitUserSetting = v
        autoHitSurvivorEnabled = v or autoCatchEnabled or autoCatchEXEnabled
    end
})

V_KillerSection:Toggle({
    Title = "Auto Hook Survivor",
    Description = "Picks up knocked survivors and transports them to the nearest hook to hang them",
    Default = false,
    Callback = function(v)
        autoHookSurvivorEnabled = v
    end
})

-- Unfreezes Killer root part and clears anti-cheat / server-anchor lock flags
local function unlockKillerMotion(myChar, myHrp)
    if myHrp and myHrp.Anchored then
        pcall(function() myHrp.Anchored = false end)
    end
    if myChar then
        pcall(function()
            myChar:SetAttribute("Immobile", false)
            myChar:SetAttribute("AC_ServerAnchor", false)
            myChar:SetAttribute("Rooted", false)
        end)
    end
end

-- Computes upright unobstructed stand CFrame 1.2 studs adjacent to knocked body (Auto Catch EX only)
local function getBodyPickupCFrameEX(myChar, bodyChar)
    local dHrp = bodyChar and bodyChar:FindFirstChild("HumanoidRootPart")
    if not dHrp then return nil end

    local rayParams = RaycastParams.new()
    rayParams.FilterType = Enum.RaycastFilterType.Exclude
    rayParams.RespectCanCollide = true
    local filterList = { bodyChar }
    if myChar then table.insert(filterList, myChar) end
    rayParams.FilterDescendantsInstances = filterList

    local groundRay = workspace:Raycast(dHrp.Position + Vector3.new(0, 1.2, 0), Vector3.new(0, -10, 0), rayParams)
    local groundY = groundRay and groundRay.Position.Y or (dHrp.Position.Y - 0.5)
    local clampedY = math.clamp(groundY + 2.6, dHrp.Position.Y + 0.4, dHrp.Position.Y + 3.0)

    local back = -Vector3.new(dHrp.CFrame.LookVector.X, 0, dHrp.CFrame.LookVector.Z)
    back = (back.Magnitude > 0.1) and back.Unit or Vector3.new(0, 0, -1)
    local right = Vector3.new(-back.Z, 0, back.X)

    local horizOffset = back * 1.2
    for _, dir in ipairs({ back, right, -right, -back }) do
        if not workspace:Raycast(dHrp.Position, dir * 1.6, rayParams) then
            horizOffset = dir * 1.2
            break
        end
    end

    local standPos = Vector3.new(dHrp.Position.X + horizOffset.X, clampedY, dHrp.Position.Z + horizOffset.Z)
    local levelLookTarget = Vector3.new(dHrp.Position.X, standPos.Y, dHrp.Position.Z)
    return CFrame.lookAt(standPos, levelLookTarget)
end

-- Real-position verifier for Auto Catch EX: checks actual HRP position vs target, retrying every 0.0001s until arrived
local function teleportVerifyEX(myChar, myHrp, getTargetCF, tolerance, maxAttempts)
    if not myHrp or not myHrp.Parent then return false, nil end
    local tol = tolerance or 3.0
    local tries = maxAttempts or 12
    local lastCF = nil

    for attempt = 1, tries do
        unlockKillerMotion(myChar, myHrp)
        local targetCF = getTargetCF()
        if not targetCF then return false, nil end
        lastCF = targetCF

        myHrp.CFrame = targetCF
        myHrp.AssemblyLinearVelocity = Vector3.zero
        myHrp.AssemblyAngularVelocity = Vector3.zero

        task.wait(0.0001)

        if not myHrp or not myHrp.Parent then return false, targetCF end
        unlockKillerMotion(myChar, myHrp)
        local freshCF = getTargetCF() or targetCF
        lastCF = freshCF
        local realDist = (myHrp.Position - freshCF.Position).Magnitude
        if realDist <= tol and not myHrp.Anchored then
            myHrp.CFrame = freshCF
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
            return true, freshCF
        end
    end

    return false, lastCF
end

-- Holds EX Killer real position within drift tolerance using 0.0001s checks without fighting carry/hook animations
local function holdVerifyPositionEX(myChar, myHrp, getTargetCF, holdSeconds, maxDrift, interruptFn)
    local endTime = tick() + (holdSeconds or 0.05)
    local driftLimit = maxDrift or 3.0
    while tick() < endTime and scriptRunning do
        if interruptFn and interruptFn() then
            return false
        end
        local targetCF = getTargetCF()
        if not targetCF or not myHrp or not myHrp.Parent then
            return false
        end
        if (myHrp.Position - targetCF.Position).Magnitude > driftLimit or myHrp.Anchored then
            unlockKillerMotion(myChar, myHrp)
            myHrp.CFrame = targetCF
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero
        end
        task.wait(0.0001)
    end
    return true
end

-- Dedicated Auto Catch EX State Machine (Strict Target & Hook Lock + Heartbeat Velocity-Intercept + 0.0001s Real-Position Verify + LungeDetect Sure-Hit)
local function runAutoCatchEXSession(thisSession)
    local function checkCatchActive()
        return autoCatchEXEnabled and (catchSession == thisSession) and scriptRunning
    end

    task.spawn(function()
        local lockedCatchSurvivor = nil
        local lockedHookPart = nil
        local lockedHookCF = nil
        local currentCarryTarget = nil

        -- EX Heartbeat Velocity-Intercept & Carry/Hook Tracking State
        local exHeartbeatConn = nil
        local exAfterAttackConn = nil
        local exAttackLockConn = nil
        local exActiveTarget = nil
        local exHoldHookPart = nil
        local exHoldHookCF = nil
        local exHoldBodyChar = nil
        local exGluedStartTime = 0
        local exLastSamplePos = nil
        local exLastSampleTime = 0
        local exMeasuredFrameVel = nil
        local exStationaryAngleIdx = 0

        local ex = {
            pickupAttempts = 0,
            lastNotificationPhase = nil,
            trackedCatchChar = nil,
            botsIgnoredThisRound = false,
            lastBotCheckTime = 0,
            sawUprightThisWave = false,
            postKnockPauseDone = false,
            postKnockPauseStart = 0,
            postKnockPauseUntil = 0,
            lastSwingStartTime = 0,
            targetLockHP = nil,
            lastDamageTime = 0,
            failPauseUntil = 0,
            failPauseStart = 0,
            lastCountedHitTime = 0,
            afterAttackCooldownUntil = 0,
            serverAttackLock = false,
            serverAttackLockUntil = 0,
            pendingFallbackSwingAt = 0,
            prevIsAttacking = false,
            curSwingCounted = false,
            swingEndedAt = 0
        }
        local exTargetFailHits = 0

        local function resetExTargetHitTracking(targetModel)
            exTargetFailHits = 0
            exFailPauseActive = false
            ex.failPauseUntil = 0
            ex.failPauseStart = 0
            ex.lastCountedHitTime = 0
            ex.afterAttackCooldownUntil = 0
            ex.pendingFallbackSwingAt = 0
            ex.prevIsAttacking = false
            ex.curSwingCounted = false
            ex.swingEndedAt = 0
            local sHumInit = targetModel and targetModel:FindFirstChildOfClass("Humanoid")
            ex.targetLockHP = sHumInit and sHumInit.Health or 100
            ex.lastDamageTime = tick()
        end

        local function triggerExFailPause()
            if exFailPauseActive then return end
            if not lockedCatchSurvivor or isEXTargetOutOfPlay(lockedCatchSurvivor) or isEXTargetTrulyKnocked(lockedCatchSurvivor) then
                return
            end
            local dur = math.clamp(tonumber(exFailPauseDuration) or 0, 0, 3)
            if dur <= 0 then
                exTargetFailHits = 0
                ex.pendingFallbackSwingAt = 0
                return
            end
            exFailPauseActive = true
            ex.failPauseStart = tick()
            ex.failPauseUntil = ex.failPauseStart + dur
            exActiveTarget = nil
            exGluedStartTime = 0
            exLastSamplePos = nil
            exMeasuredFrameVel = nil
            ex.pendingFallbackSwingAt = 0
            ex.curSwingCounted = false
            ex.swingEndedAt = 0
            exTargetFailHits = 0
            if player.Character then
                setKillerChaseCollision(player.Character, true)
            end
            WindUI:Notify({
                Title = "⏸️ EX Cooldown Pause",
                Content = string.format("3 hits failed to knock target — pausing teleport & hit for %.1fs (same target locked).", dur),
                Duration = math.clamp(dur, 1.2, 2.5)
            })
        end

        local function registerExHitAttempt(dedupGap, cooldownExt)
            if not checkCatchActive() or exFailPauseActive then return end
            if not lockedCatchSurvivor or isEXTargetOutOfPlay(lockedCatchSurvivor) or isEXTargetTrulyKnocked(lockedCatchSurvivor) then
                return
            end
            local now = tick()
            if ex.curSwingCounted and (now - ex.lastCountedHitTime) < (dedupGap or 0.90) then
                if cooldownExt and cooldownExt > 0 then
                    ex.afterAttackCooldownUntil = math.max(ex.afterAttackCooldownUntil, now + cooldownExt)
                end
                return
            end
            ex.curSwingCounted = true
            ex.swingEndedAt = 0
            ex.lastCountedHitTime = now
            ex.pendingFallbackSwingAt = 0
            if cooldownExt and cooldownExt > 0 then
                ex.afterAttackCooldownUntil = math.max(ex.afterAttackCooldownUntil, now + cooldownExt)
            end
            exTargetFailHits = exTargetFailHits + 1
            if exTargetFailHits >= 3 then
                triggerExFailPause()
            end
        end

        local function stopExHeartbeat()
            if exHeartbeatConn then
                pcall(function() exHeartbeatConn:Disconnect() end)
                exHeartbeatConn = nil
            end
            if exAfterAttackConn then
                pcall(function() exAfterAttackConn:Disconnect() end)
                exAfterAttackConn = nil
            end
            if exAttackLockConn then
                pcall(function() exAttackLockConn:Disconnect() end)
                exAttackLockConn = nil
            end
            exActiveTarget = nil
            exHoldHookPart = nil
            exHoldHookCF = nil
            exHoldBodyChar = nil
            exGluedStartTime = 0
            exLastSamplePos = nil
            exMeasuredFrameVel = nil
            exStationaryAngleIdx = 0
            ex.targetLockHP = nil
            exFailPauseActive = false
            ex.failPauseUntil = 0
            exTargetFailHits = 0
            exPostKnockPauseActive = false
            ex.postKnockPauseStart = 0
            ex.postKnockPauseUntil = 0
            ex.postKnockPauseDone = false
            ex.sawUprightThisWave = false
            if player.Character then
                setKillerChaseCollision(player.Character, true)
            end
        end

        pcall(function()
            local remotes = getVDRemotes()
            if remotes and remotes.Attacks then
                local afterAttackRemote = remotes.Attacks:FindFirstChild("AfterAttack")
                if afterAttackRemote and afterAttackRemote:IsA("RemoteEvent") then
                    exAfterAttackConn = afterAttackRemote.OnClientEvent:Connect(function(isHit)
                        if not checkCatchActive() or exFailPauseActive then return end
                        if not lockedCatchSurvivor or isEXTargetOutOfPlay(lockedCatchSurvivor) or isEXTargetTrulyKnocked(lockedCatchSurvivor) then
                            return
                        end
                        if exGluedStartTime == 0 and (tick() - ex.lastSwingStartTime) > 1.5 then
                            return
                        end
                        registerExHitAttempt(0.35, (isHit == true) and 2.5 or 1.3)
                    end)
                end
                local attackLockRemote = remotes.Attacks:FindFirstChild("AttackLock")
                if attackLockRemote and attackLockRemote:IsA("RemoteEvent") then
                    exAttackLockConn = attackLockRemote.OnClientEvent:Connect(function(locked)
                        if type(locked) == "boolean" then
                            ex.serverAttackLock = locked
                            ex.serverAttackLockUntil = locked and (tick() + 3.2) or 0
                        end
                    end)
                end
            end
        end)

        exHeartbeatConn = RunService.Heartbeat:Connect(function()
            if not checkCatchActive() then
                stopExHeartbeat()
                return
            end
            local myChar = player.Character
            local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
            if not myHrp then
                exGluedStartTime = 0
                return
            end

            -- 0. EX Cooldown Pauses: disable teleport & chase lock while waiting out fail or post-knockdown cooldown
            if exFailPauseActive or exPostKnockPauseActive then
                exGluedStartTime = 0
                exLastSamplePos = nil
                exMeasuredFrameVel = nil
                setKillerChaseCollision(myChar, true)
                return
            end

            -- 1. EX Hooking Hold Guard (only corrects position if drifted > 3.2 studs, allowing Hook animation to complete)
            if exHoldHookPart and exHoldHookPart.Parent then
                unlockKillerMotion(myChar, myHrp)
                local standCF = exHoldHookCF or getHookStandCFrameEX(exHoldHookPart)
                if (myHrp.Position - standCF.Position).Magnitude > 3.2 then
                    myHrp.CFrame = standCF
                    myHrp.AssemblyLinearVelocity = Vector3.zero
                    myHrp.AssemblyAngularVelocity = Vector3.zero
                end
                return
            end

            -- 2. EX Body Pickup Hold Guard (corrects position if body crawled or Killer drifted > 3.0 studs)
            if exHoldBodyChar and exHoldBodyChar.Parent then
                local dHrp = exHoldBodyChar:FindFirstChild("HumanoidRootPart")
                if dHrp then
                    unlockKillerMotion(myChar, myHrp)
                    local pickupCF = getBodyPickupCFrameEX(myChar, exHoldBodyChar)
                    if pickupCF and (myHrp.Position - pickupCF.Position).Magnitude > 3.0 then
                        myHrp.CFrame = pickupCF
                        myHrp.AssemblyLinearVelocity = Vector3.zero
                        myHrp.AssemblyAngularVelocity = Vector3.zero
                    end
                end
                return
            end

            -- 3. EX Upright Target Velocity-Intercept Lock (strict: stays glued until genuinely knocked down, out of play, or >= 700 studs away)
            local target = exActiveTarget
            if not target or not target.Parent or isEXTargetOutOfPlay(target, myHrp) or isEXTargetTrulyKnocked(target) or isKillerCarrying(myChar) then
                exGluedStartTime = 0
                exLastSamplePos = nil
                exMeasuredFrameVel = nil
                setKillerChaseCollision(myChar, true)
                return
            end

            local sHrp = target:FindFirstChild("HumanoidRootPart")
            if not sHrp then
                exGluedStartTime = 0
                return
            end

            local now = tick()
            if exLastSamplePos and exLastSampleTime > 0 then
                local dt = now - exLastSampleTime
                if dt > 0.0001 and dt < 0.25 then
                    exMeasuredFrameVel = (sHrp.Position - exLastSamplePos) / dt
                end
            end
            exLastSamplePos = sHrp.Position
            exLastSampleTime = now

            unlockKillerMotion(myChar, myHrp)
            setKillerChaseCollision(myChar, false)
            myHrp.CFrame = computeInterceptCFrame(sHrp, exMeasuredFrameVel, target, exStationaryAngleIdx)
            myHrp.AssemblyLinearVelocity = Vector3.zero
            myHrp.AssemblyAngularVelocity = Vector3.zero

            local cam = workspace.CurrentCamera
            if cam then
                cam.CFrame = CFrame.lookAt(cam.CFrame.Position, sHrp.Position + Vector3.new(0, 0.25, 0))
            end

            local dist = (myHrp.Position - sHrp.Position).Magnitude
            if dist <= 4.8 then
                if exGluedStartTime == 0 then
                    exGluedStartTime = now
                end
            else
                exGluedStartTime = 0
            end
        end)

        while checkCatchActive() do
            local ok, err = pcall(function()
                local myChar = player.Character
                local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                if not myHrp then
                    exActiveTarget = nil
                    exHoldHookPart = nil
                    exHoldBodyChar = nil
                    task.wait(0.05)
                    return
                end

                -- Never operate in Lobby, Post-match end screen, or Map Loading / Intro
                if isEntityInLobbyOrSpectating(myChar, player)
                    or (vdESPState and ((vdESPState.hasGlobalMatchEnded and vdESPState.hasGlobalMatchEnded()) or (vdESPState.isMatchLoadingOrIntro and vdESPState.isMatchLoadingOrIntro()))) then
                    exActiveTarget = nil
                    exHoldHookPart = nil
                    exHoldBodyChar = nil
                    currentKillerTarget = nil
                    lockedCatchSurvivor = nil
                    setKillerChaseCollision(myChar, true)
                    task.wait(0.15)
                    return
                end

                -- Reset per-round latches whenever Killer character respawns / changes match
                if ex.trackedCatchChar ~= myChar then
                    ex.trackedCatchChar = myChar
                    ex.botsIgnoredThisRound = false
                    catchBotsIgnoredActive = false
                    ex.lastBotCheckTime = 0
                    lockedCatchSurvivor = nil
                    lockedHookPart = nil
                    lockedHookCF = nil
                    currentCarryTarget = nil
                    ex.sawUprightThisWave = false
                    ex.postKnockPauseDone = false
                    exPostKnockPauseActive = false
                    ex.postKnockPauseStart = 0
                    ex.postKnockPauseUntil = 0
                end

                -- Check if 5+ targets are detected with at least one bot (within < 700 studs; if so, ignore all bots this round)
                if not ex.botsIgnoredThisRound and (tick() - ex.lastBotCheckTime) >= 0.25 then
                    ex.lastBotCheckTime = tick()
                    local shouldIgnore, totalCount, botCount = evaluateCatchBotIgnore(myChar, EX_MAX_TARGET_DISTANCE)
                    if shouldIgnore then
                        ex.botsIgnoredThisRound = true
                        catchBotsIgnoredActive = true
                        if lockedCatchSurvivor and isSurvivorBot(lockedCatchSurvivor) then
                            lockedCatchSurvivor = nil
                        end
                        if currentCarryTarget and isSurvivorBot(currentCarryTarget) then
                            currentCarryTarget = nil
                        end
                        WindUI:Notify({
                            Title = "🤖 Bot Ignored",
                            Content = string.format("Detected %d targets (%d bot) — focusing real players only.", totalCount, botCount),
                            Duration = 2.5
                        })
                    end
                end

                -- ====================================================
                -- PRIORITY 1: KNOCK DOWN ALL SURVIVORS (< 700 STUDS) FIRST
                -- Strict Target Lock: never switches away until lockedCatchSurvivor is truly knocked down (or out of play / >= 700 studs)
                -- ====================================================
                if lockedCatchSurvivor then
                    if (ex.botsIgnoredThisRound and isSurvivorBot(lockedCatchSurvivor))
                        or isEXTargetOutOfPlay(lockedCatchSurvivor, myHrp)
                        or isEXTargetTrulyKnocked(lockedCatchSurvivor) then
                        lockedCatchSurvivor = nil
                        resetExTargetHitTracking(nil)
                    end
                end

                if not lockedCatchSurvivor then
                    local uprightSurvivor = findNearestSurvivor(ex.botsIgnoredThisRound, EX_MAX_TARGET_DISTANCE)
                    if uprightSurvivor then
                        lockedCatchSurvivor = uprightSurvivor
                        exGluedStartTime = 0
                        exLastSamplePos = nil
                        exMeasuredFrameVel = nil
                        exStationaryAngleIdx = 0
                        resetExTargetHitTracking(lockedCatchSurvivor)
                    end
                end

                if lockedCatchSurvivor and lockedCatchSurvivor:FindFirstChild("HumanoidRootPart") then
                    ex.sawUprightThisWave = true
                    ex.postKnockPauseDone = false
                    exPostKnockPauseActive = false
                    ex.postKnockPauseStart = 0
                    ex.postKnockPauseUntil = 0
                    exHoldHookPart = nil
                    exHoldBodyChar = nil

                    -- If currently in 3-failed-hits cooldown pause: hold off instant teleport & auto-hit until pause finishes, keeping SAME locked target
                    if exFailPauseActive then
                        local now = tick()
                        local liveDur = math.clamp(tonumber(exFailPauseDuration) or 0, 0, 3)
                        local effectiveUntil = math.min(ex.failPauseUntil, ex.failPauseStart + liveDur)
                        if liveDur <= 0 or now >= effectiveUntil then
                            exFailPauseActive = false
                            ex.failPauseUntil = 0
                            ex.failPauseStart = 0
                            exTargetFailHits = 0
                            ex.pendingFallbackSwingAt = 0
                            ex.curSwingCounted = false
                            ex.swingEndedAt = 0
                            ex.afterAttackCooldownUntil = 0
                            ex.serverAttackLock = false
                            exGluedStartTime = 0
                            exLastSamplePos = nil
                            exMeasuredFrameVel = nil
                            ex.lastDamageTime = tick()
                        else
                            exActiveTarget = nil
                            exGluedStartTime = 0
                            setKillerChaseCollision(myChar, true)
                            task.wait(0.01)
                            return
                        end
                    end

                    -- Revived / active survivor detected! Prioritize knocking down all survivors first.
                    if isKillerCarrying(myChar) then
                        exActiveTarget = nil
                        local quickHook = (lockedHookPart and lockedHookPart.Parent) and lockedHookPart or findNearestAvailableHookEX()
                        local hookDist = quickHook and (myHrp.Position - quickHook.Position).Magnitude or math.huge
                        if quickHook and hookDist <= 5.5 then
                            exHoldHookPart = quickHook
                            exHoldHookCF = lockedHookCF or getHookStandCFrameEX(quickHook)
                            teleportVerifyEX(myChar, myHrp, function() return exHoldHookCF end, 3.2, 8)
                            local reqId = HttpService:GenerateGUID(false)
                            local remotes = getVDRemotes()
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookEvent") then
                                pcall(function() remotes.Carry.HookEvent:FireServer(quickHook, reqId, myChar) end)
                            end
                            task.wait(0.05)
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                pcall(function() remotes.Carry.HookCommit:FireServer(quickHook, reqId, myChar) end)
                            end
                            exHoldHookPart = nil
                            if not isKillerCarrying(myChar) then
                                lockedHookPart = nil
                                lockedHookCF = nil
                            end
                        else
                            local remotes = getVDRemotes()
                            if remotes.Carry and remotes.Carry:FindFirstChild("DropSurvivorEvent") then
                                pcall(function() remotes.Carry.DropSurvivorEvent:FireServer() end)
                            end
                            local dropDeadline = tick() + 0.30
                            local nextDropFire = tick() + 0.12
                            while tick() < dropDeadline and isKillerCarrying(myChar) and checkCatchActive() do
                                if tick() >= nextDropFire then
                                    nextDropFire = tick() + 0.12
                                    if remotes.Carry and remotes.Carry:FindFirstChild("DropSurvivorEvent") then
                                        pcall(function() remotes.Carry.DropSurvivorEvent:FireServer() end)
                                    end
                                end
                                task.wait(0.02)
                            end
                            if not isKillerCarrying(myChar) then
                                lockedHookPart = nil
                                lockedHookCF = nil
                            end
                        end
                    else
                        lockedHookPart = nil
                        lockedHookCF = nil
                    end

                    currentCarryTarget = nil
                    ex.pickupAttempts = 0

                    unlockKillerMotion(myChar, myHrp)

                    if ex.lastNotificationPhase ~= "hunting" then
                        ex.lastNotificationPhase = "hunting"
                        WindUI:Notify({
                            Title = "⚡ EX Sure-Hit Hunting",
                            Content = "Velocity-intercept lock active on target until knockdown...",
                            Duration = 1.8
                        })
                    end

                    currentKillerTarget = lockedCatchSurvivor
                    local sHrp = lockedCatchSurvivor.HumanoidRootPart

                    -- Track damage progress on stationary targets & count landed damage hits cleanly
                    local sHum = lockedCatchSurvivor:FindFirstChildOfClass("Humanoid")
                    local curHP = sHum and sHum.Health or 100
                    if ex.targetLockHP == nil then
                        ex.targetLockHP = curHP
                        ex.lastDamageTime = tick()
                    elseif curHP < ex.targetLockHP then
                        ex.targetLockHP = curHP
                        ex.lastDamageTime = tick()
                        exStationaryAngleIdx = 0
                        registerExHitAttempt(0.40, 2.3)
                        if exFailPauseActive then
                            return
                        end
                    end

                    -- EX Mode: Real-position verify + 0.0001s retry + Heartbeat intercept/stationary lock
                    exActiveTarget = lockedCatchSurvivor
                    setKillerChaseCollision(myChar, false)
                    local targetCF, targetSpeed = computeInterceptCFrame(sHrp, exMeasuredFrameVel, lockedCatchSurvivor, exStationaryAngleIdx)
                    local isStationary = (targetSpeed or 0) <= 1.5
                    local realDist = (myHrp.Position - targetCF.Position).Magnitude
                    if realDist > 3.5 or myHrp.Anchored then
                        teleportVerifyEX(myChar, myHrp, function()
                            if sHrp and sHrp.Parent then
                                local cf = computeInterceptCFrame(sHrp, exMeasuredFrameVel, lockedCatchSurvivor, exStationaryAngleIdx)
                                return cf
                            end
                            return nil
                        end, 3.5, 10)
                    else
                        myHrp.CFrame = targetCF
                        myHrp.AssemblyLinearVelocity = Vector3.zero
                        myHrp.AssemblyAngularVelocity = Vector3.zero
                    end

                    -- Rotate angle & step closer if stationary target took no damage after 0.28s
                    if isStationary and exGluedStartTime > 0 and (tick() - exGluedStartTime) >= 0.065 and (tick() - ex.lastDamageTime) >= 0.28 then
                        exStationaryAngleIdx = (exStationaryAngleIdx + 1) % 8
                        ex.lastDamageTime = tick()
                        local rotCF = computeInterceptCFrame(sHrp, exMeasuredFrameVel, lockedCatchSurvivor, exStationaryAngleIdx)
                        myHrp.CFrame = rotCF
                        myHrp.AssemblyLinearVelocity = Vector3.zero
                        myHrp.AssemblyAngularVelocity = Vector3.zero
                    end

                    -- Wait >= 60ms of real-position replication before swinging so stationary hits don't misfire into miss lock
                    local settleThreshold = isStationary and 0.06 or 0.045
                    if exGluedStartTime > 0 and (tick() - exGluedStartTime) >= settleThreshold then
                        if not isKillerStunnedOrLocked(myChar) then
                            local now = tick()
                            if ex.serverAttackLock and ex.serverAttackLockUntil > 0 and now > ex.serverAttackLockUntil then
                                ex.serverAttackLock = false
                            end

                            local isAttackingNow = myChar:GetAttribute("isAttacking") == true or myChar:GetAttribute("isLunging") == true
                            if isAttackingNow and not ex.prevIsAttacking then
                                ex.curSwingCounted = false
                                ex.swingEndedAt = 0
                            elseif not isAttackingNow and ex.prevIsAttacking then
                                if not ex.curSwingCounted then
                                    ex.swingEndedAt = now
                                end
                            elseif not isAttackingNow and ex.swingEndedAt > 0 and (now - ex.swingEndedAt) >= 0.10 then
                                registerExHitAttempt(0.45, 0.9)
                                ex.swingEndedAt = 0
                                if exFailPauseActive then
                                    ex.prevIsAttacking = false
                                    return
                                end
                            end
                            ex.prevIsAttacking = isAttackingNow

                            local includeLunge = (not isStationary) or (exStationaryAngleIdx % 2 == 1)
                            if (now - lastKillerHitTime) >= 0.12 then
                                executeKillerHitEX(lockedCatchSurvivor, true, exMeasuredFrameVel, exStationaryAngleIdx, includeLunge)
                                lastKillerHitTime = now
                                ex.lastSwingStartTime = now
                                if ex.pendingFallbackSwingAt == 0 then
                                    ex.pendingFallbackSwingAt = now
                                elseif not ex.serverAttackLock and not isAttackingNow and ex.swingEndedAt == 0 and now >= ex.afterAttackCooldownUntil and (now - ex.pendingFallbackSwingAt) >= 0.60 then
                                    registerExHitAttempt(0.55, 0)
                                    ex.pendingFallbackSwingAt = now
                                    if exFailPauseActive then
                                        return
                                    end
                                end
                            elseif (now - ex.lastSwingStartTime) <= 0.12 or isAttackingNow then
                                executeKillerHitEX(lockedCatchSurvivor, false, exMeasuredFrameVel, exStationaryAngleIdx, includeLunge)
                            end
                        end
                    end
                    return
                end

                -- ====================================================
                -- PRIORITY 2: ALL SURVIVORS ARE KNOCKED DOWN (0 UPRIGHT)
                -- SEQUENTIAL PICKUP & HOOK PIPELINE WITH STRICT LOCKING
                -- ====================================================
                lockedCatchSurvivor = nil
                exActiveTarget = nil
                exGluedStartTime = 0
                setKillerChaseCollision(myChar, true)

                -- Post-All-Knockdown Stop (0 - 6s configurable via slider, default 3s) before picking up & hooking
                if ex.sawUprightThisWave and not ex.postKnockPauseDone then
                    local liveDur = math.clamp(tonumber(exPostKnockWaitDuration) or 0, 0, 6)
                    local hasTargetToHook = isKillerCarrying(myChar) or (findNearestDownedSurvivor(ex.botsIgnoredThisRound, EX_MAX_TARGET_DISTANCE) ~= nil)
                    if liveDur > 0 and hasTargetToHook then
                        local now = tick()
                        if not exPostKnockPauseActive then
                            exPostKnockPauseActive = true
                            ex.postKnockPauseStart = now
                            ex.postKnockPauseUntil = now + liveDur
                            WindUI:Notify({
                                Title = "⏸️ All Survivors Knocked",
                                Content = string.format("Stopping %.1fs before picking up & hooking survivors...", liveDur),
                                Duration = math.clamp(liveDur, 1.2, 3.0)
                            })
                        end
                        local effectiveUntil = math.min(ex.postKnockPauseUntil, ex.postKnockPauseStart + liveDur)
                        if now < effectiveUntil then
                            task.wait(0.01)
                            return
                        end
                    end
                    exPostKnockPauseActive = false
                    ex.postKnockPauseDone = true
                    ex.postKnockPauseStart = 0
                    ex.postKnockPauseUntil = 0
                end

                -- ----------------------------------------------------
                -- STEP A: IF CARRYING SURVIVOR -> TRANSPORT TO LOCKED HOOK & HANG
                -- Strict Hook Lock: NEVER change lockedHookPart unless carried survivor is hooked!
                -- ----------------------------------------------------
                local carrying = isKillerCarrying(myChar)
                if carrying then
                    exHoldBodyChar = nil
                    if not lockedHookPart or not lockedHookPart.Parent then
                        lockedHookPart = findNearestAvailableHookEX()
                        lockedHookCF = lockedHookPart and getHookStandCFrameEX(lockedHookPart) or nil
                    end

                    local hookPart = lockedHookPart
                    if hookPart and hookPart.Parent then
                        if ex.lastNotificationPhase ~= "hooking" then
                            ex.lastNotificationPhase = "hooking"
                            WindUI:Notify({ Title = "🪝 Hooking Survivor", Content = "Locked onto hook — hanging carried survivor...", Duration = 1.5 })
                        end

                        local standCF = lockedHookCF or getHookStandCFrameEX(hookPart)
                        lockedHookCF = standCF
                        exHoldHookCF = standCF
                        exHoldHookPart = hookPart
                        local function getCurHookCF()
                            return (hookPart and hookPart.Parent) and standCF or nil
                        end
                        local lastHookReviveCheck = 0
                        local function hasRevivedDuringHook()
                            if (tick() - lastHookReviveCheck) >= 0.04 then
                                lastHookReviveCheck = tick()
                                return findNearestSurvivor(ex.botsIgnoredThisRound, EX_MAX_TARGET_DISTANCE) ~= nil
                            end
                            return false
                        end
                        local function isHookInterrupted()
                            return not checkCatchActive() or not isKillerCarrying(myChar) or hasRevivedDuringHook()
                        end

                        -- EX Real Position Verification: retry every 0.0001s until Killer is confirmed at hook
                        teleportVerifyEX(myChar, myHrp, getCurHookCF, 2.8, 15)
                        -- Allow 50ms server-replication settle at hook before firing HookEvent so server never rejects by distance
                        holdVerifyPositionEX(myChar, myHrp, getCurHookCF, 0.05, 3.0, isHookInterrupted)
                        if isHookInterrupted() then
                            exHoldHookPart = nil
                            exHoldHookCF = nil
                            if not isKillerCarrying(myChar) then
                                lockedHookPart = nil
                                lockedHookCF = nil
                            end
                            return
                        end

                        local reqId = HttpService:GenerateGUID(false)
                        local remotes = getVDRemotes()

                        local function fireHookSequence(curReqId)
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookEvent") then
                                pcall(function() remotes.Carry.HookEvent:FireServer(hookPart, curReqId, myChar) end)
                            end
                            local hookModel = hookPart:FindFirstAncestorOfClass("Model") or hookPart.Parent
                            if hookModel then
                                for _, prompt in ipairs(hookModel:GetDescendants()) do
                                    if prompt:IsA("ProximityPrompt") and typeof(fireproximityprompt) == "function" then
                                        pcall(function() fireproximityprompt(prompt) end)
                                    end
                                end
                            end
                            holdVerifyPositionEX(myChar, myHrp, getCurHookCF, 0.08, 3.0, isHookInterrupted)
                            if isKillerCarrying(myChar) and remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, curReqId, myChar) end)
                            end
                        end

                        fireHookSequence(reqId)

                        -- Status verification: wait and check if target survivor is successfully hooked
                        local hookWaitTimeout = tick() + 0.75
                        local lastCommitRetry = tick()
                        local didFullHookRetry = false
                        while tick() < hookWaitTimeout and isKillerCarrying(myChar) and checkCatchActive() do
                            if hasRevivedDuringHook() then
                                break
                            end
                            if (myHrp.Position - standCF.Position).Magnitude > 3.2 or myHrp.Anchored then
                                unlockKillerMotion(myChar, myHrp)
                                myHrp.CFrame = standCF
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                            end
                            if not didFullHookRetry and (hookWaitTimeout - tick()) <= 0.40 then
                                didFullHookRetry = true
                                reqId = HttpService:GenerateGUID(false)
                                fireHookSequence(reqId)
                            elseif (tick() - lastCommitRetry) >= 0.08 then
                                lastCommitRetry = tick()
                                if remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                    pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, reqId, myChar) end)
                                end
                            end
                            task.wait(0.0001)
                        end

                        exHoldHookPart = nil
                        exHoldHookCF = nil

                        local isHooked = false
                        if currentCarryTarget and isCharacterHooked(currentCarryTarget) then
                            isHooked = true
                        elseif not isKillerCarrying(myChar) then
                            isHooked = true
                        end

                        if isHooked then
                            WindUI:Notify({ Title = "🪝 Survivor Hooked!", Content = "Target successfully hung. Moving to next knocked survivor...", Duration = 1.8 })
                            currentCarryTarget = nil
                            lockedHookPart = nil
                            lockedHookCF = nil
                        end
                        -- If not yet hooked: keep lockedHookPart & lockedHookCF intact and retry same hook!
                    end
                    return
                end

                exHoldHookPart = nil
                lockedHookPart = nil
                lockedHookCF = nil

                -- ----------------------------------------------------
                -- STEP B: NOT CARRYING -> PICK UP KNOCKED SURVIVOR (< 700 STUDS) WITH STATUS CHECK
                -- ----------------------------------------------------
                local carryHrp = currentCarryTarget and currentCarryTarget:FindFirstChild("HumanoidRootPart")
                local carryOutOfRange = carryHrp and ((myHrp.Position - carryHrp.Position).Magnitude >= EX_MAX_TARGET_DISTANCE)
                if not currentCarryTarget or carryOutOfRange or (ex.botsIgnoredThisRound and isSurvivorBot(currentCarryTarget)) or not isSurvivorDowned(currentCarryTarget) then
                    currentCarryTarget = findNearestDownedSurvivor(ex.botsIgnoredThisRound, EX_MAX_TARGET_DISTANCE)
                end

                if currentCarryTarget and currentCarryTarget:FindFirstChild("HumanoidRootPart") then
                    currentKillerTarget = currentCarryTarget
                    local dHrp = currentCarryTarget.HumanoidRootPart

                    if ex.lastNotificationPhase ~= "pickup" then
                        ex.lastNotificationPhase = "pickup"
                        WindUI:Notify({ Title = "🎒 Picking Up Survivor", Content = "Approaching knocked body to carry...", Duration = 1.5 })
                    end

                    local function getCurBodyCF()
                        if currentCarryTarget and currentCarryTarget.Parent then
                            return getBodyPickupCFrameEX(myChar, currentCarryTarget)
                        end
                        return nil
                    end
                    local lastPickupReviveCheck = 0
                    local function hasRevivedDuringPickup()
                        if (tick() - lastPickupReviveCheck) >= 0.04 then
                            lastPickupReviveCheck = tick()
                            return findNearestSurvivor(ex.botsIgnoredThisRound, EX_MAX_TARGET_DISTANCE) ~= nil
                        end
                        return false
                    end
                    local function isPickupInterrupted()
                        return not checkCatchActive() or isKillerCarrying(myChar) or hasRevivedDuringPickup()
                    end

                    exHoldBodyChar = currentCarryTarget
                    setKillerChaseCollision(myChar, true)
                    -- EX Real Position Verification: retry every 0.0001s until Killer is confirmed upright on the body
                    teleportVerifyEX(myChar, myHrp, getCurBodyCF, 2.8, 15)
                    -- Brief 40ms replication settle so server confirms proximity before CarrySurvivorEvent
                    holdVerifyPositionEX(myChar, myHrp, getCurBodyCF, 0.04, 2.8, isPickupInterrupted)
                    if isPickupInterrupted() then
                        exHoldBodyChar = nil
                        return
                    end

                    local cam = workspace.CurrentCamera
                    if cam and dHrp and dHrp.Parent then
                        cam.CFrame = CFrame.lookAt(cam.CFrame.Position, dHrp.Position)
                    end

                    local remotes = getVDRemotes()
                    local function fireCarryAttempt()
                        if remotes.Carry and remotes.Carry:FindFirstChild("CarrySurvivorEvent") then
                            pcall(function() remotes.Carry.CarrySurvivorEvent:FireServer(currentCarryTarget) end)
                        end
                        for _, prompt in ipairs(currentCarryTarget:GetDescendants()) do
                            if prompt:IsA("ProximityPrompt") and typeof(fireproximityprompt) == "function" then
                                pcall(function() fireproximityprompt(prompt) end)
                            end
                        end
                    end

                    fireCarryAttempt()

                    -- Status verification: ultra-fast polling & continuous drift-only enforcement while pickup confirms
                    local pickupWaitTimeout = tick() + 0.45
                    local lastPickupReFire = tick()
                    while tick() < pickupWaitTimeout and not isKillerCarrying(myChar) and checkCatchActive() do
                        if hasRevivedDuringPickup() then
                            break
                        end
                        local liveCF = getCurBodyCF()
                        if liveCF and ((myHrp.Position - liveCF.Position).Magnitude > 3.0 or myHrp.Anchored) then
                            unlockKillerMotion(myChar, myHrp)
                            myHrp.CFrame = liveCF
                            myHrp.AssemblyLinearVelocity = Vector3.zero
                            myHrp.AssemblyAngularVelocity = Vector3.zero
                        end
                        if (tick() - lastPickupReFire) >= 0.14 then
                            lastPickupReFire = tick()
                            fireCarryAttempt()
                        end
                        task.wait(0.0001)
                    end

                    exHoldBodyChar = nil

                    local isPickedUp = isKillerCarrying(myChar)
                        or (currentCarryTarget:GetAttribute("IsCarried") == true)
                        or (currentCarryTarget:GetAttribute("isCarried") == true)
                        or (currentCarryTarget:GetAttribute("BeingCarried") == true)

                    if isPickedUp then
                        WindUI:Notify({ Title = "🎒 Body Picked Up!", Content = "Confirmed! Transporting to nearest hook...", Duration = 1.5 })
                        ex.pickupAttempts = 0
                    elseif not isKillerStunnedOrLocked(myChar) then
                        ex.pickupAttempts = ex.pickupAttempts + 1
                    end
                    return
                end

                exHoldBodyChar = nil

                -- ----------------------------------------------------
                -- ALL SURVIVORS HOOKED / DEAD / ESCAPED
                -- ----------------------------------------------------
                currentKillerTarget = nil
                lockedCatchSurvivor = nil
                lockedHookPart = nil
                lockedHookCF = nil
                currentCarryTarget = nil
                ex.sawUprightThisWave = false
                ex.postKnockPauseDone = false
                exPostKnockPauseActive = false
                ex.postKnockPauseStart = 0
                ex.postKnockPauseUntil = 0
                if ex.lastNotificationPhase ~= "complete" then
                    ex.lastNotificationPhase = "complete"
                    WindUI:Notify({ Title = "✅ All Survivors Secured", Content = "All survivors knocked down & hooked! Monitoring for revives...", Duration = 2.5 })
                end
                task.wait(0.08)
            end)
            if not ok then
                task.wait(0.03)
            end
            task.wait(0.01)
        end

        stopExHeartbeat()
        currentKillerTarget = nil
        lockedCatchSurvivor = nil
        lockedHookPart = nil
        lockedHookCF = nil
        currentCarryTarget = nil
        if not (autoCatchEnabled or autoCatchEXEnabled) then
            catchBotsIgnoredActive = false
        end
    end)
end

-- Standard Auto Catch Survivor (Reverted cleanly to v1.02 baseline)
vdESPState.autoCatchToggle = V_KillerSection:Toggle({
    Title = "Auto Catch Survivor",
    Description = "Lock spam teleport to survivor & hit, take body immediately, and put on hook",
    Default = false,
    Callback = function(v)
        autoCatchEnabled = v
        if v then
            autoCatchEXEnabled = false
            exFailPauseActive = false
            exPostKnockPauseActive = false
        end
        catchSession = catchSession + 1
        local thisSession = catchSession

        if not v then
            if not autoCatchEXEnabled then
                currentKillerTarget = nil
                catchBotsIgnoredActive = false
                if not standaloneAimUserSetting then
                    autoAimSurvivorEnabled = false
                    updateKillerAim()
                end
                if not standaloneHitUserSetting then
                    autoHitSurvivorEnabled = false
                end
            end
            return
        end

        autoAimSurvivorEnabled = true
        autoHitSurvivorEnabled = true
        updateKillerAim()

        local function checkCatchActive()
            return autoCatchEnabled and (catchSession == thisSession) and scriptRunning
        end

        task.spawn(function()
            local lockedCatchSurvivor = nil
            local currentCarryTarget = nil
            local pickupAttempts = 0
            local hookAttempts = 0
            local lastNotificationPhase = nil
            local trackedCatchChar = nil
            local botsIgnoredThisRound = false
            local lastBotCheckTime = 0

            while checkCatchActive() do
                local ok, err = pcall(function()
                    local myChar = player.Character
                    local myHrp = myChar and myChar:FindFirstChild("HumanoidRootPart")
                    if not myHrp then task.wait(0.1) return end

                    -- Reset per-round bot-ignore latch whenever Killer character respawns / changes match
                    if trackedCatchChar ~= myChar then
                        trackedCatchChar = myChar
                        botsIgnoredThisRound = false
                        catchBotsIgnoredActive = false
                        lastBotCheckTime = 0
                    end

                    -- Check if 5+ targets are detected with at least one bot (if so, ignore all bots this round)
                    if not botsIgnoredThisRound and (tick() - lastBotCheckTime) >= 0.25 then
                        lastBotCheckTime = tick()
                        local shouldIgnore, totalCount, botCount = evaluateCatchBotIgnore(myChar)
                        if shouldIgnore then
                            botsIgnoredThisRound = true
                            catchBotsIgnoredActive = true
                            if lockedCatchSurvivor and isSurvivorBot(lockedCatchSurvivor) then
                                lockedCatchSurvivor = nil
                            end
                            if currentCarryTarget and isSurvivorBot(currentCarryTarget) then
                                currentCarryTarget = nil
                            end
                            WindUI:Notify({
                                Title = "🤖 Bot Ignored",
                                Content = string.format("Detected %d targets (%d bot) — focusing real players only.", totalCount, botCount),
                                Duration = 2.5
                            })
                        end
                    end

                    -- ====================================================
                    -- PRIORITY 1: KNOCK DOWN ALL SURVIVORS FIRST
                    -- (Continuous check: if ANY survivor is upright/revived/unhooked)
                    -- ====================================================
                    local uprightSurvivor = findNearestSurvivor(botsIgnoredThisRound)
                    if uprightSurvivor then
                        -- Revived / active survivor detected! Prioritize knocking down all survivors first.
                        -- If killer is currently carrying, handle carry drop or rapid hook if already adjacent
                        if isKillerCarrying(myChar) then
                            local hookPart, hookDist = findNearestAvailableHook()
                            if hookPart and hookDist <= 5.5 then
                                -- Already right in front of the hook! Quick hang to not waste carry
                                local standCF = getHookStandCFrame(hookPart)
                                myHrp.CFrame = standCF
                                local reqId = HttpService:GenerateGUID(false)
                                local remotes = getVDRemotes()
                                if remotes.Carry and remotes.Carry:FindFirstChild("HookEvent") then
                                    pcall(function() remotes.Carry.HookEvent:FireServer(hookPart, reqId, myChar) end)
                                end
                                task.wait(0.05)
                                if remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                    pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, reqId, myChar) end)
                                end
                            else
                                -- Drop survivor immediately so killer moves at full speed and can attack!
                                local remotes = getVDRemotes()
                                if remotes.Carry and remotes.Carry:FindFirstChild("DropSurvivorEvent") then
                                    pcall(function() remotes.Carry.DropSurvivorEvent:FireServer() end)
                                end
                                task.wait(0.01)
                            end
                        end

                        currentCarryTarget = nil
                        pickupAttempts = 0
                        hookAttempts = 0

                        -- Unfreeze movement if anchored or immobile during hunting
                        if myHrp.Anchored then
                            pcall(function() myHrp.Anchored = false end)
                        end
                        pcall(function()
                            myChar:SetAttribute("Immobile", false)
                            myChar:SetAttribute("AC_ServerAnchor", false)
                        end)

                        -- Retain lock on target until they are knocked down (skipping ignored bots)
                        if not lockedCatchSurvivor or (botsIgnoredThisRound and isSurvivorBot(lockedCatchSurvivor)) or not isSurvivorValidTarget(lockedCatchSurvivor) then
                            lockedCatchSurvivor = uprightSurvivor
                        end

                        if lockedCatchSurvivor and lockedCatchSurvivor:FindFirstChild("HumanoidRootPart") then
                            if lastNotificationPhase ~= "hunting" then
                                lastNotificationPhase = "hunting"
                                WindUI:Notify({ Title = "⚔️ Knocking Down Survivors", Content = "Hunting upright survivors until all are downed...", Duration = 1.8 })
                            end

                            currentKillerTarget = lockedCatchSurvivor
                            local sHrp = lockedCatchSurvivor.HumanoidRootPart

                            -- Ultra-fast 0.001s instant teleport directly behind survivor (1.8 studs behind, facing back)
                            local behindPos = sHrp.Position - (sHrp.CFrame.LookVector * 1.8) + Vector3.new(0, 0.2, 0)
                            local behindCF = CFrame.lookAt(behindPos, sHrp.Position)
                            myHrp.CFrame = behindCF
                            myHrp.AssemblyLinearVelocity = Vector3.zero
                            myHrp.AssemblyAngularVelocity = Vector3.zero
                            task.wait(0.001)
                            if sHrp and sHrp.Parent then
                                local refreshBehindPos = sHrp.Position - (sHrp.CFrame.LookVector * 1.8) + Vector3.new(0, 0.2, 0)
                                behindCF = CFrame.lookAt(refreshBehindPos, sHrp.Position)
                                myHrp.CFrame = behindCF
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                            end

                            -- Lock camera at survivor
                            local cam = workspace.CurrentCamera
                            if cam and sHrp and sHrp.Parent then
                                cam.CFrame = CFrame.lookAt(cam.CFrame.Position, sHrp.Position + Vector3.new(0, 1.2, 0))
                            end

                            -- Execute attack at ultra-fast 0.001s cycle
                            if (tick() - lastKillerHitTime) >= 0.001 then
                                executeKillerHit(lockedCatchSurvivor)
                                lastKillerHitTime = tick()
                            end
                            return
                        end
                    end

                    -- ====================================================
                    -- PRIORITY 2: ALL SURVIVORS ARE KNOCKED DOWN (0 UPRIGHT)
                    -- SEQUENTIAL PICKUP & HOOK PIPELINE WITH STATUS VERIFICATION
                    -- ====================================================
                    lockedCatchSurvivor = nil

                    -- ----------------------------------------------------
                    -- STEP A: IF CARRYING SURVIVOR -> TRANSPORT TO HOOK & HANG
                    -- ----------------------------------------------------
                    local carrying = isKillerCarrying(myChar)
                    if carrying then
                        local hookPart, hookDist = findNearestAvailableHook()
                        if hookPart then
                            if lastNotificationPhase ~= "hooking" then
                                lastNotificationPhase = "hooking"
                                WindUI:Notify({ Title = "🪝 Hooking Survivor", Content = "Transporting carried survivor to hook...", Duration = 1.5 })
                            end

                            local standCF = getHookStandCFrame(hookPart)
                            for attempt = 1, 2 do
                                myHrp.CFrame = standCF
                                myHrp.AssemblyLinearVelocity = Vector3.zero
                                myHrp.AssemblyAngularVelocity = Vector3.zero
                                task.wait(0.001)
                            end

                            local reqId = HttpService:GenerateGUID(false)
                            local remotes = getVDRemotes()

                            -- 1. Fire HookEvent (Client -> Server initiation)
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookEvent") then
                                pcall(function() remotes.Carry.HookEvent:FireServer(hookPart, reqId, myChar) end)
                            end

                            -- 2. Fire ProximityPrompts on the hook
                            local hookModel = hookPart:FindFirstAncestorOfClass("Model") or hookPart.Parent
                            if hookModel then
                                for _, prompt in ipairs(hookModel:GetDescendants()) do
                                    if prompt:IsA("ProximityPrompt") and typeof(fireproximityprompt) == "function" then
                                        pcall(function() fireproximityprompt(prompt) end)
                                    end
                                end
                            end

                            -- 3. Delay matching native game interaction cycle before HookCommit
                            task.wait(0.05)

                            -- 4. Fire HookCommit (Client -> Server confirmation)
                            if remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, reqId, myChar) end)
                            end

                            -- Status verification: wait and check if target survivor is successfully hooked
                            local hookWaitTimeout = tick() + 0.45
                            while tick() < hookWaitTimeout and isKillerCarrying(myChar) and checkCatchActive() do
                                -- Interruption check: did any survivor revive while hooking?
                                if findNearestSurvivor(botsIgnoredThisRound) ~= nil then
                                    break
                                end
                                task.wait(0.01)
                                if isKillerCarrying(myChar) and remotes.Carry and remotes.Carry:FindFirstChild("HookCommit") then
                                    pcall(function() remotes.Carry.HookCommit:FireServer(hookPart, reqId, myChar) end)
                                end
                            end

                            local isHooked = false
                            if currentCarryTarget and isCharacterHooked(currentCarryTarget) then
                                isHooked = true
                            elseif not isKillerCarrying(myChar) then
                                isHooked = true
                            end

                            if isHooked then
                                WindUI:Notify({ Title = "🪝 Survivor Hooked!", Content = "Target successfully hung. Moving to next knocked survivor...", Duration = 1.8 })
                                currentCarryTarget = nil
                                hookAttempts = 0
                            else
                                hookAttempts = hookAttempts + 1
                            end
                        end
                        return
                    end

                    -- ----------------------------------------------------
                    -- STEP B: NOT CARRYING -> PICK UP KNOCKED SURVIVOR WITH STATUS CHECK
                    -- ----------------------------------------------------
                    if not currentCarryTarget or (botsIgnoredThisRound and isSurvivorBot(currentCarryTarget)) or not isSurvivorDowned(currentCarryTarget) then
                        currentCarryTarget = findNearestDownedSurvivor(botsIgnoredThisRound)
                    end

                    if currentCarryTarget and currentCarryTarget:FindFirstChild("HumanoidRootPart") then
                        currentKillerTarget = currentCarryTarget
                        local dHrp = currentCarryTarget.HumanoidRootPart

                        if lastNotificationPhase ~= "pickup" then
                            lastNotificationPhase = "pickup"
                            WindUI:Notify({ Title = "🎒 Picking Up Survivor", Content = "Approaching knocked body to carry...", Duration = 1.5 })
                        end

                        -- Calculate floor stand position directly over / adjacent to downed body
                        local rayParams = RaycastParams.new()
                        rayParams.FilterType = Enum.RaycastFilterType.Exclude
                        local filterList = { currentCarryTarget }
                        if myChar then table.insert(filterList, myChar) end
                        rayParams.FilterDescendantsInstances = filterList

                        local groundRay = workspace:Raycast(dHrp.Position + Vector3.new(0, 3, 0), Vector3.new(0, -15, 0), rayParams)
                        local groundY = groundRay and groundRay.Position.Y or (dHrp.Position.Y - 0.5)
                        local standPos = Vector3.new(dHrp.Position.X, groundY + 2.2, dHrp.Position.Z)
                        local targetCF = CFrame.lookAt(standPos, dHrp.Position)

                        for attempt = 1, 2 do
                            myHrp.CFrame = targetCF
                            myHrp.AssemblyLinearVelocity = Vector3.zero
                            myHrp.AssemblyAngularVelocity = Vector3.zero
                            task.wait(0.001)
                        end

                        -- Lock camera at the downed body
                        local cam = workspace.CurrentCamera
                        if cam then
                            cam.CFrame = CFrame.lookAt(cam.CFrame.Position, dHrp.Position)
                        end

                        -- Execute Carry / Pick Up via Remote
                        local remotes = getVDRemotes()
                        if remotes.Carry and remotes.Carry:FindFirstChild("CarrySurvivorEvent") then
                            pcall(function() remotes.Carry.CarrySurvivorEvent:FireServer(currentCarryTarget) end)
                        end

                        -- Trigger any ProximityPrompts on the survivor
                        for _, prompt in ipairs(currentCarryTarget:GetDescendants()) do
                            if prompt:IsA("ProximityPrompt") and typeof(fireproximityprompt) == "function" then
                                pcall(function() fireproximityprompt(prompt) end)
                            end
                        end

                        -- Status verification: 0.001s polling check if target survivor is picked up
                        local pickupWaitTimeout = tick() + 0.25
                        while tick() < pickupWaitTimeout and not isKillerCarrying(myChar) and checkCatchActive() do
                            -- Interruption check: did any survivor revive while picking up?
                            if findNearestSurvivor(botsIgnoredThisRound) ~= nil then
                                break
                            end
                            task.wait(0.001)
                        end

                        local isPickedUp = isKillerCarrying(myChar)
                            or (currentCarryTarget:GetAttribute("IsCarried") == true)
                            or (currentCarryTarget:GetAttribute("isCarried") == true)
                            or (currentCarryTarget:GetAttribute("BeingCarried") == true)

                        if isPickedUp then
                            WindUI:Notify({ Title = "🎒 Body Picked Up!", Content = "Confirmed! Transporting to nearest hook...", Duration = 1.5 })
                            pickupAttempts = 0
                        else
                            pickupAttempts = pickupAttempts + 1
                        end
                        return
                    end

                    -- ----------------------------------------------------
                    -- ALL SURVIVORS HOOKED / DEAD / ESCAPED
                    -- ----------------------------------------------------
                    currentKillerTarget = nil
                    lockedCatchSurvivor = nil
                    currentCarryTarget = nil
                    if lastNotificationPhase ~= "complete" then
                        lastNotificationPhase = "complete"
                        WindUI:Notify({ Title = "✅ All Survivors Secured", Content = "All survivors knocked down & hooked! Monitoring for revives...", Duration = 2.5 })
                    end
                    task.wait(0.05)
                end)
                if not ok then
                    task.wait(0.01)
                end
                task.wait(0.001)
            end
            currentKillerTarget = nil
            lockedCatchSurvivor = nil
            currentCarryTarget = nil
            if not autoCatchEXEnabled then
                catchBotsIgnoredActive = false
            end
        end)
    end
})

vdESPState.autoCatchEXToggle = V_KillerSection:Toggle({
    Title = "Auto Catch EX",
    Description = "Experimental: Heartbeat velocity-intercept & LungeDetect sure-hit + strict target & hook lock",
    Default = false,
    Callback = function(v)
        autoCatchEXEnabled = v
        exFailPauseActive = false
        exPostKnockPauseActive = false
        if v then
            autoCatchEnabled = false
        end
        catchSession = catchSession + 1
        local thisSession = catchSession

        if not v then
            exFailPauseActive = false
            exPostKnockPauseActive = false
            if not autoCatchEnabled then
                currentKillerTarget = nil
                catchBotsIgnoredActive = false
                if not standaloneAimUserSetting then
                    autoAimSurvivorEnabled = false
                    updateKillerAim()
                end
                if not standaloneHitUserSetting then
                    autoHitSurvivorEnabled = false
                end
            end
            return
        end

        autoAimSurvivorEnabled = true
        autoHitSurvivorEnabled = true
        updateKillerAim()

        runAutoCatchEXSession(thisSession)
    end
})

V_KillerSection:Slider({
    Title = "EX Fail Hit Cooldown (s)",
    Description = "Pause teleport & auto hit (seconds) after 3 hits fail to knock current target (0 - 3s, default 2s)",
    Step = 0.1,
    Value = {
        Min = 0,
        Max = 3,
        Default = 2,
    },
    Callback = function(val)
        exFailPauseDuration = math.clamp(tonumber(val) or 2, 0, 3)
    end
})

V_KillerSection:Slider({
    Title = "EX Post-Knockdown Delay (s)",
    Description = "Stop after knocking down all survivors before picking up & hooking (0 - 6s, default 3s)",
    Step = 0.1,
    Value = {
        Min = 0,
        Max = 6,
        Default = 3,
    },
    Callback = function(val)
        exPostKnockWaitDuration = math.clamp(tonumber(val) or 3, 0, 6)
    end
})

-- Ensure Killer section expands cleanly to full height after tab / mobile layout initialization
pcall(function()
    if V_KillerSection and type(V_KillerSection.RefreshLayout) == "function" then
        task.defer(function()
            pcall(function() V_KillerSection:RefreshLayout() end)
        end)
        task.delay(0.25, function()
            pcall(function() V_KillerSection:RefreshLayout() end)
        end)
    end
end)

-- ============================================================
-- GLOBAL SHUTDOWN BRIDGE (v1.50)
-- ============================================================
-- The base script's "Unload Script & Close UI" button lives OUTSIDE this module, so
-- it cannot see the module's locals (cleanGenESP, cleanKillerESP, cleanSurvivorESP,
-- ghostRepairEXEnabled, ...). stopScript() therefore cleaned NOTHING: every highlight,
-- every billboard and every worker thread survived the unload, and the next script
-- load stacked ANOTHER copy of all of it on top of the old one. That is how a few
-- script loads (or a few matches) could exhaust the client's memory.
-- This bridge gives the base script a single entry point that really cleans up.
do
    local function safeDisconnect(conn)
        if conn then
            pcall(function() conn:Disconnect() end)
        end
    end

    _G.RielShutdownVD = function()
        -- 1. Switch every visual feature off (their callbacks stop their workers).
        pcall(function() killerESPEnabled = false end)
        pcall(function() genESPEnabled = false end)
        pcall(function() survivorESPEnabled = false end)
        pcall(function() if vdESPState.hookESPEnabled then vdESPState.hookESPEnabled = false end end)
        pcall(function() cleanAllESPs(true) end)

        -- 2. Stop the survivor / killer automation.
        pcall(function()
            if vdESPState.shutdownAllEXOnMatchEnd then
                vdESPState.shutdownAllEXOnMatchEnd(nil)
            end
        end)

        -- 3. Release the self-driven repair animations (Animation + AnimationTrack).
        pcall(function()
            if vdESPState.stopAllRepairAnimations then
                vdESPState.stopAllRepairAnimations()
            end
        end)

        -- 4. Disconnect the module level RunService / event connections.
        safeDisconnect(skillcheckConn); skillcheckConn = nil
        safeDisconnect(skillcheckManualConn); skillcheckManualConn = nil
        safeDisconnect(travelNoClipConn); travelNoClipConn = nil
        safeDisconnect(ghostEXSteppedConn); ghostEXSteppedConn = nil
        safeDisconnect(ghostEXHeartbeatConn); ghostEXHeartbeatConn = nil
        safeDisconnect(aimConn); aimConn = nil
        safeDisconnect(noClipConn); noClipConn = nil
        safeDisconnect(killerAimConn); killerAimConn = nil

        -- 5. RESTORE the hooked remotes and the metamethod.
        -- hookmetamethod / hookfunction replace the function FOREVER. Without the restore
        -- the next execution of the script hooked the ALREADY hooked function, so every
        -- remote fire of the ENTIRE game went through one more interceptor (and one more
        -- generator resolution) per script run.
        pcall(function()
            if vdOriginalNamecall and typeof(hookmetamethod) == "function" then
                hookmetamethod(game, "__namecall", vdOriginalNamecall)
                vdOriginalNamecall = nil
            end
        end)
        pcall(function()
            if typeof(hookfunction) == "function" then
                for remote, original in pairs(vdHookedFireServers) do
                    if remote and original then
                        hookfunction(remote.FireServer, original)
                    end
                end
                vdHookedFireServers = {}
            end
        end)

        -- 6. Drop the stale per-match caches.
        pcall(function() completedGenerators = {} end)
        repairOwnerToken = nil
        repairOwnerExpiry = 0
        _G.RielShutdownVD = nil
    end
end


end


do
local DiscordTab = Window:Tab({
    Title = "Discord",
    Icon = "message-circle"
})

local DiscordSection = DiscordTab:Section({
    Title = "Community"
})

DiscordSection:Button({
    Title = "Join our discord for more (Copy)",
    Description = "Click to copy Discord link",
    Callback = function()
        setclipboard("https://discord.gg/AYYfZVCRZG")
        WindUI:Notify({
            Title = "Discord Link Copied",
            Content = "Discord link copied to clipboard!",
            Duration = 3
        })
    end
})

DiscordSection:Button({
    Title = "❌ Unload Script & Close UI",
    Description = "Stops all automation, clears visuals, and closes UI",
    Callback = function()
        stopScript()
    end
})

charAddedConn = player.CharacterAdded:Connect(function(char)
    character = char
    humanoid = char:WaitForChild("Humanoid")
    if flyEnabled then
        task.wait(1)
        stopFly()
        startFly()
    end
end)


print("==================================================")
print("✅ [Riel Private v" .. RIEL_VERSION .. "] All tabs and automations loaded successfully!")
print("✅ [Riel Private v" .. RIEL_VERSION .. "] UI is active and ready.")
print("==================================================")

-- v1.50: register the shutdown hook so a SECOND execution of this script stops the
-- first one cleanly instead of stacking a duplicate copy of every hook, connection
-- and worker thread on top of it (that duplication is what made the client degrade
-- until it crashed).
if getgenv then
    getgenv().__RIEL_PREVIOUS_RUN = function()
        pcall(function()
            if stopScript then stopScript() end
        end)
    end
end

end
