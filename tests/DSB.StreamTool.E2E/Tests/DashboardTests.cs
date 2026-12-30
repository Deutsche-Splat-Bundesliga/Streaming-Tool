using System.Text.RegularExpressions;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;

namespace DSB.StreamTool.E2E.Tests;

// Intentionally not [Parallelizable]: this fixture shares the backend's single global
// broadcast-state row with the other E2E fixtures (Sidebar/Dialog/Overlay). Running fixtures
// concurrently means one fixture's state writes get SignalR-broadcast to every open page and can
// mutate or detach DOM elements another fixture is mid-interaction with - especially under
// WebKit's slower rendering. See #103.
[TestFixture]
public class DashboardTests : PageTest
{
    private const string BaseUrl = "http://localhost:4200";

    /// <summary>
    /// Opens the unified settings dialog from the sidebar.
    /// </summary>
    private async Task OpenSettingsDialog()
    {
        var settingsButton = Page.Locator(".sidebar__button[aria-label='Settings']");
        await settingsButton.ClickAsync();
        await Expect(Page.Locator("main.settings-dialog")).ToBeVisibleAsync();
    }

    /// <summary>
    /// Selects a category tab inside the open settings dialog by its visible label text.
    /// </summary>
    private async Task SelectSettingsCategory(string categoryLabel)
    {
        var navItem = Page.Locator(".settings-dialog__nav-item", new() { HasTextString = categoryLabel });
        await navItem.ClickAsync();
    }

    [Test]
    public async Task Dashboard_Loads_ShowsTopbar()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".topbar")).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__input--tournament")).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__section--info")).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__input--team-alpha")).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__input--team-bravo")).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__score")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_Loads_TopbarLeagueFormat()
    {
        await Page.GotoAsync(BaseUrl);
        await TourneySettingsDialog_ClickTourneyFormatButton(Page, "League");

        await Expect(Page.Locator(".topbar__input--number").First).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__input--number").Last).ToBeVisibleAsync();

        await Expect(Page.Locator(".topbar__select--division")).ToBeVisibleAsync();
        var options = Page.Locator(".topbar__select--division option");
        var count = await options.CountAsync();
        Assert.That(count, Is.GreaterThan(0), "Division select should have at least one option.");
    }

    [Test]
    public async Task Dashboard_Loads_TopbarStandardFormat()
    {
        await Page.GotoAsync(BaseUrl);
        await TourneySettingsDialog_ClickTourneyFormatButton(Page, "Standard");

        await Expect(Page.Locator(".topbar__input--bracket")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_Topbar_Teams_BothInputsAreVisible()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".topbar__input--team-alpha")).ToBeVisibleAsync();
        await Expect(Page.Locator(".topbar__input--team-bravo")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_Topbar_Teams_InputsRespectMaxLength()
    {
        await Page.GotoAsync(BaseUrl);

        var alphaInput = Page.Locator(".topbar__input--team-alpha");
        var bravoInput = Page.Locator(".topbar__input--team-bravo");
        // maxLength is 30 characters
        await alphaInput.ClearAsync();
        await alphaInput.FillAsync("1WayTooLongTeamNameHereSeriously");

        await bravoInput.ClearAsync();
        await bravoInput.FillAsync("2WayTooLongTeamNameHereSeriously");

        var alphaValue = await alphaInput.InputValueAsync();
        var bravoValue = await bravoInput.InputValueAsync();
        Assert.That(alphaValue.Length, Is.LessThanOrEqualTo(30), "Team alpha name should be capped at 30 characters.");
        Assert.That(bravoValue.Length, Is.LessThanOrEqualTo(30), "Team bravo name should be capped at 30 characters.");
    }

    [Test]
    public async Task Dashboard_Loads_ShowsSidebar()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".sidebar")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_Loads_ShowsDashboardContainer()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".dashboard")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_Loads_ShowsAddMapButton()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".dashboard__add-map")).ToBeVisibleAsync();
        await Expect(Page.Locator(".dashboard__add-text")).ToContainTextAsync("Add Map");
    }

    [Test]
    public async Task Dashboard_AddMap_IncreasesMapCardCount()
    {
        await Page.GotoAsync(BaseUrl);
        var initialCount = await Page.Locator(".map-card").CountAsync();

        await Page.Locator(".dashboard__add-map").ClickAsync();

        await Expect(Page.Locator(".map-card")).ToHaveCountAsync(initialCount + 1);
    }

    [Test]
    public async Task Dashboard_MapCard_ShowsTeamButtons()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".sidebar")).ToBeVisibleAsync();

        var count = await Page.Locator(".map-card").CountAsync();
        if (count == 0)
        {
            await Page.Locator(".dashboard__add-map").ClickAsync();
            await Expect(Page.Locator(".map-card").First).ToBeVisibleAsync();
        }

        await Expect(Page.Locator(".map-card__controls button").First).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_MapCard_ShowsCounterpickButton()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".sidebar")).ToBeVisibleAsync();

        var count = await Page.Locator(".map-card").CountAsync();
        if (count == 0)
        {
            await Page.Locator(".dashboard__add-map").ClickAsync();
            await Expect(Page.Locator(".map-card").First).ToBeVisibleAsync();
        }

        await Expect(Page.Locator(".map-card__action-button--counterpick").First).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_MapCard_ShowsEditButton()
    {
        await Page.GotoAsync(BaseUrl);

        var count = await Page.Locator(".map-card").CountAsync();
        if (count == 0)
            await Page.Locator(".dashboard__add-map").ClickAsync();

        await Expect(Page.Locator(".map-card__action-button--edit").First).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_MapCard_EditButton_OpensEditMenu()
    {
        await Page.GotoAsync(BaseUrl);

        var count = await Page.Locator(".map-card").CountAsync();
        if (count == 0)
            await Page.Locator(".dashboard__add-map").ClickAsync();

        await Page.Locator(".map-card__action-button--edit").First.ClickAsync();
        // The app-edit-card host has no CSS dimensions; check the inner div which has position:absolute + explicit size
        await Expect(Page.Locator(".map-card__edit-menu .edit-menu")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Dashboard_MapCard_EditMenu_CanBeClosed()
    {
        await Page.GotoAsync(BaseUrl);
        await Expect(Page.Locator(".sidebar")).ToBeVisibleAsync();

        var count = await Page.Locator(".map-card").CountAsync();
        if (count == 0)
        {
            await Page.Locator(".dashboard__add-map").ClickAsync();
            await Expect(Page.Locator(".map-card").First).ToBeVisibleAsync();
        }

        await Page.Locator(".map-card__action-button--edit").First.ClickAsync();
        await Expect(Page.Locator(".map-card__edit-menu .edit-menu")).ToBeVisibleAsync();

        // Force the click because WebKit may report the div as unstable during Angular re-renders
        await Page.Locator(".edit-menu__close").ClickAsync(new() { Force = true });
        await Expect(Page.Locator(".map-card__edit-menu")).ToHaveCountAsync(0);
    }

    [Test]
    public async Task Dashboard_MapCard_MapSelect_IsVisible()
    {
        await Page.GotoAsync(BaseUrl);

        var count = await Page.Locator(".map-card").CountAsync();
        if (count == 0)
            await Page.Locator(".dashboard__add-map").ClickAsync();

        await Expect(Page.Locator(".map-card__map-select").First).ToBeVisibleAsync();
    }

    /// <summary>
    /// Clicks the tournament format button to test topbar settings
    /// </summary>
    /// <param name="currentPage">Current page that the tester is running on</param>
    /// <param name="formatLabel">Localized label of the format button ("standard" or "league")</param>
    public async Task TourneySettingsDialog_ClickTourneyFormatButton(IPage currentPage, string formatLabel)
    {
        await OpenSettingsDialog();
        await SelectSettingsCategory("Tournament Settings");

        var formatButton = currentPage.Locator($".tournament-tab__mode-button:has-text(\"{formatLabel}\")");
        await Expect(formatButton).ToBeVisibleAsync();

        var formatButtonIsActive = await formatButton.EvaluateAsync<bool>("el => el.classList.contains('tournament-tab__mode-button--active')");
        if (!formatButtonIsActive)
        {
            await formatButton.ClickAsync();
            await Expect(formatButton).ToHaveClassAsync(new Regex(@"\btournament-tab__mode-button--active\b"));
        }
    }
}
