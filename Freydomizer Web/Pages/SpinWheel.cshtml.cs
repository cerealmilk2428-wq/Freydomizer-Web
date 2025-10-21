using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using System.Collections.Generic;
using System.Linq;

namespace SpinWheelWebsite.Pages
{
    // Apply IgnoreAntiforgeryToken at the PageModel level so fetch() POST calls work without antiforgery tokens.
    [IgnoreAntiforgeryToken]
    public class SpinWheelModel : PageModel
    {
        // Restored for tooling stability (removing this const can produce ENCO033 until app restart)
        private const string SessionKey = "Prizes";

        private static readonly List<string> DefaultPrizes = new() { "Prize 1", "Prize 2", "Prize 3", "Prize 4", "Prize 5", "Prize 6" };

        // Application-wide shared list (visible and editable by all visitors)
        private static List<string> SharedPrizes = new List<string>(DefaultPrizes);
        private static readonly object SharedLock = new();

        public void OnGet()
        {
            // page loads; client will fetch current list via handler
        }

        // Returns the prizes as JSON (copy to avoid exposing internal list)
        public JsonResult OnGetGetPrizes()
        {
            lock (SharedLock)
            {
                return new JsonResult(SharedPrizes.ToList());
            }
        }

        // Adds a prize via AJAX (expects JSON { "newPrize": "Name" })
        public JsonResult OnPostAddPrizeAjax([FromBody] PrizeRequest? request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.NewPrize))
            {
                lock (SharedLock) { return new JsonResult(SharedPrizes.ToList()); }
            }

            var trimmed = request.NewPrize!.Trim();
            lock (SharedLock)
            {
                SharedPrizes.Add(trimmed);
                return new JsonResult(SharedPrizes.ToList());
            }
        }

        // Removes a prize at an index via AJAX (expects JSON { "index": 0 })
        public JsonResult OnPostRemovePrizeAjax([FromBody] RemoveRequest? request)
        {
            if (request == null)
            {
                lock (SharedLock) { return new JsonResult(SharedPrizes.ToList()); }
            }

            lock (SharedLock)
            {
                if (request.Index >= 0 && request.Index < SharedPrizes.Count)
                {
                    SharedPrizes.RemoveAt(request.Index);
                }
                return new JsonResult(SharedPrizes.ToList());
            }
        }

        // Clears all prizes and restores defaults (application-wide)
        public JsonResult OnPostResetPrizesAjax()
        {
            lock (SharedLock)
            {
                SharedPrizes = new List<string>(DefaultPrizes);
                return new JsonResult(SharedPrizes.ToList());
            }
        }

        public class PrizeRequest
        {
            public string? NewPrize { get; set; }
        }

        public class RemoveRequest
        {
            public int Index { get; set; }
        }
    }
}